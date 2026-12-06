"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEMO_INTERVAL_MS,
  FETCH_TIMEOUT_MS,
  HISTORY_WINDOW_MS,
  INITIAL_LOAD_CAP,
  MEMORY_CAP,
  POLL_INTERVAL_MS,
  RESUBSCRIBE_DELAY_MS,
  SAFETY_POLL_MS,
  TABLE_ROWS,
} from "@/lib/config";
import { createDemoGenerator } from "@/lib/demo";
import { normalizeReading, rowTime } from "@/lib/format";
import { startAuto, type ScenarioId } from "@/lib/scenarios";
import { getSupabase } from "@/lib/supabase";
import type { ConnectionStatus, Reading, Session, SessionState } from "@/lib/types";

/**
 * Rows in memory, oldest first, merged by id. Anything older than 60 minutes
 * before the newest row is dropped (the newest 50 are always kept for the
 * technical table).
 */
function useRowStore() {
  const [rows, setRows] = useState<Reading[]>([]);
  const mapRef = useRef(new Map<number, Reading>());

  const merge = useCallback((incoming: readonly Reading[]) => {
    const map = mapRef.current;
    let changed = false;
    for (const r of incoming) {
      if (!map.has(r.id)) {
        map.set(r.id, r);
        changed = true;
      }
    }
    if (!changed) return;
    const all = [...map.values()].sort((a, b) => rowTime(a) - rowTime(b) || a.id - b.id);
    const newest = rowTime(all[all.length - 1]);
    const first = Math.max(0, all.length - MEMORY_CAP);
    const kept: Reading[] = [];
    for (let i = first; i < all.length; i++) {
      const r = all[i];
      if (rowTime(r) >= newest - HISTORY_WINDOW_MS || i >= all.length - TABLE_ROWS) kept.push(r);
    }
    map.clear();
    for (const r of kept) map.set(r.id, r);
    setRows(kept);
  }, []);

  const reset = useCallback(() => {
    mapRef.current.clear();
    setRows([]);
  }, []);

  return { rows, merge, reset };
}

export interface LiveState {
  rows: Reading[];
  latest: Reading | null;
  /** Live connection state; "off" when the live source is switched off. */
  status: ConnectionStatus;
  configured: boolean;
  /** True once the first fetch finished, whether it succeeded or failed. */
  attempted: boolean;
  error: string | null;
  /** Active exhibition session; only its rows are loaded. */
  session: Session | null;
  /** "unsupported" when the sessions table does not exist: all rows are shown. */
  sessionState: SessionState;
  sessionError: string | null;
  /** rain_mm of the session's first row, for "rain since session start". */
  rainBaseline: number | null;
  busy: boolean;
  startSession: () => Promise<void>;
  stopSession: () => Promise<void>;
}

const isMissingTable = (e: { code?: string; message?: string }) =>
  e.code === "42P01" || e.code === "PGRST205" || /does not exist|could not find the table/i.test(e.message ?? "");

/**
 * Supabase source: loads recent history, then keeps it current through
 * Realtime, falling back to refetching every 2 s. Reconnects by itself.
 */
export function useLiveReadings(enabled: boolean): LiveState {
  const configured = getSupabase() !== null;
  const { rows, merge, reset } = useRowStore();
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<ConnectionStatus>("connecting");
  const [session, setSession] = useState<Session | null>(null);
  const [sessionState, setSessionState] = useState<SessionState>("unknown");
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [rainBaseline, setRainBaseline] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  /** Refetch now; set by the live effect while it runs. */
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    if (!enabled) return;
    const sb = getSupabase();
    if (!sb) return;

    let disposed = false;
    let channel: RealtimeChannel | null = null;
    let subscribed = false;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let fetching = false;
    // undefined = not known yet; null = no active session.
    let current: Session | null | undefined;
    let sessionsSupported = true;
    let baselineFor: number | null = null;

    /** Load the active session; on a change, start a fresh row store. */
    const syncSession = async () => {
      const { data, error: err } = await sb
        .from("sessions")
        .select("id, started_at, ended_at")
        .is("ended_at", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .abortSignal(AbortSignal.timeout(FETCH_TIMEOUT_MS));
      if (disposed) return;
      if (err) {
        if (isMissingTable(err)) {
          sessionsSupported = false;
          current = null;
          setSessionState("unsupported");
          setSessionError("Sessions table missing: showing all readings. Run the SQL in the README.");
        } else {
          setSessionError(err.message || "Could not load the session");
        }
        return;
      }
      sessionsSupported = true;
      setSessionError(null);
      const raw = (data ?? [])[0] as Record<string, unknown> | undefined;
      const next: Session | null =
        raw && typeof raw.started_at === "string"
          ? { id: Number(raw.id), started_at: raw.started_at, ended_at: null }
          : null;
      if (current === undefined || (current?.id ?? null) !== (next?.id ?? null)) {
        reset();
        baselineFor = null;
        setRainBaseline(null);
      }
      current = next;
      setSession(next);
      setSessionState(next ? "active" : "none");
    };

    /** rain_mm of the first row in the session. */
    const syncBaseline = async () => {
      if (!current || baselineFor === current.id) return;
      const { data } = await sb
        .from("readings")
        .select("rain_mm")
        .gte("created_at", current.started_at)
        .order("created_at", { ascending: true })
        .limit(1)
        .abortSignal(AbortSignal.timeout(FETCH_TIMEOUT_MS));
      if (disposed || !data || data.length === 0) return;
      baselineFor = current.id;
      const v = Number((data[0] as Record<string, unknown>).rain_mm);
      setRainBaseline((data[0] as Record<string, unknown>).rain_mm == null || !Number.isFinite(v) ? null : v);
    };

    const refreshStatus = () => {
      if (disposed) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) setLiveStatus("offline");
      else setLiveStatus(subscribed ? "realtime" : "polling");
    };

    const fetchLatest = async (limit: number) => {
      if (fetching) return;
      fetching = true;
      try {
        await syncSession();
        if (disposed) return;
        if (sessionsSupported && !current) {
          // No active session: nothing to show from live data.
          if (current === null) setError(null);
          return;
        }
        let query = sb.from("readings").select("*");
        if (sessionsSupported && current) query = query.gte("created_at", current.started_at);
        const { data, error: err } = await query
          .order("created_at", { ascending: false })
          .limit(limit)
          .abortSignal(AbortSignal.timeout(FETCH_TIMEOUT_MS));
        if (disposed) return;
        if (err) {
          setError(err.message || "Could not load data");
          return;
        }
        setError(null);
        const parsed = (data ?? [])
          .map((r) => normalizeReading(r as Record<string, unknown>))
          .filter((r): r is Reading => r !== null);
        merge(parsed);
        if (sessionsSupported) await syncBaseline();
      } catch (e) {
        if (!disposed) setError(e instanceof Error ? e.message : "Could not load data");
      } finally {
        fetching = false;
        if (!disposed) setAttempted(true);
      }
    };

    const schedulePoll = () => {
      clearTimeout(pollTimer);
      if (disposed) return;
      pollTimer = setTimeout(
        async () => {
          await fetchLatest(subscribed ? 20 : TABLE_ROWS);
          schedulePoll();
        },
        subscribed ? SAFETY_POLL_MS : POLL_INTERVAL_MS,
      );
    };

    const subscribe = () => {
      clearTimeout(retryTimer);
      if (channel) {
        const old = channel;
        channel = null;
        void sb.removeChannel(old);
      }
      subscribed = false;
      const ch = sb.channel(`readings-live-${Date.now()}`, {
        config: { postgres_changes_options: { wait: true } },
      });
      channel = ch;
      ch.on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "readings" },
        (payload) => {
          const r = normalizeReading(payload.new as Record<string, unknown>);
          if (!r) return;
          if (sessionsSupported) {
            // Ignore rows outside the active session (e.g. experiments).
            if (!current || rowTime(r) < Date.parse(current.started_at)) return;
          }
          merge([r]);
        },
      ).subscribe((st) => {
        if (disposed || ch !== channel) return;
        if (st === "SUBSCRIBED") {
          subscribed = true;
          refreshStatus();
          void fetchLatest(TABLE_ROWS); // fill any gap while we were away
          schedulePoll();
        } else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT" || st === "CLOSED") {
          subscribed = false;
          refreshStatus();
          schedulePoll();
          clearTimeout(retryTimer);
          retryTimer = setTimeout(subscribe, RESUBSCRIBE_DELAY_MS);
        }
      });
    };

    const onOnline = () => {
      refreshStatus();
      void fetchLatest(TABLE_ROWS);
      if (!subscribed) subscribe();
      schedulePoll();
    };
    const onOffline = () => refreshStatus();
    const onVisible = () => {
      if (document.visibilityState === "visible") onOnline();
    };

    void fetchLatest(INITIAL_LOAD_CAP);
    subscribe();
    schedulePoll();
    refreshRef.current = () => fetchLatest(INITIAL_LOAD_CAP);
    // Session started or stopped on another device: refetch at once.
    const sessionChannel = sb
      .channel(`sessions-live-${Date.now()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "sessions" }, () => {
        void fetchLatest(INITIAL_LOAD_CAP);
      })
      .subscribe();
    // Report "polling" if Realtime has not connected after a few seconds.
    const statusTimer = setTimeout(refreshStatus, 4000);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      disposed = true;
      clearTimeout(pollTimer);
      clearTimeout(retryTimer);
      clearTimeout(statusTimer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void sb.removeChannel(channel);
      void sb.removeChannel(sessionChannel);
      refreshRef.current = async () => {};
    };
  }, [enabled, merge, reset]);

  const startSession = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    try {
      // started_at uses the database clock, the same clock as readings.created_at.
      const { error: err } = await sb
        .from("sessions")
        .insert({ ended_at: null })
        .abortSignal(AbortSignal.timeout(FETCH_TIMEOUT_MS));
      if (err) setSessionError(`Could not start the session: ${err.message}`);
      await refreshRef.current();
    } catch (e) {
      setSessionError(`Could not start the session: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }, []);

  const stopSession = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    try {
      const { data, error: err } = await sb
        .from("sessions")
        .update({ ended_at: new Date().toISOString() })
        .is("ended_at", null)
        .select("id")
        .abortSignal(AbortSignal.timeout(FETCH_TIMEOUT_MS));
      if (err) setSessionError(`Could not stop the session: ${err.message}`);
      else if (!data || data.length === 0)
        setSessionError("Could not stop the session: check the update policy on the sessions table.");
      await refreshRef.current();
    } catch (e) {
      setSessionError(`Could not stop the session: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }, []);

  const status: ConnectionStatus = !configured ? "unconfigured" : enabled ? liveStatus : "off";
  return {
    rows,
    latest: rows[rows.length - 1] ?? null,
    status,
    configured,
    attempted,
    error,
    session,
    sessionState,
    sessionError,
    rainBaseline,
    busy,
    startSession,
    stopSession,
  };
}

/**
 * Generated data, one row every 5 s, with an hour of Auto demo history. Never
 * touches Supabase. Changing `scenario` steers the next rows without
 * resetting the history, so levels move on from where they are.
 */
export function useSimReadings(
  enabled: boolean,
  scenario: ScenarioId,
): { rows: Reading[]; latest: Reading | null } {
  const { rows, merge, reset } = useRowStore();
  const scenarioRef = useRef(scenario);
  useEffect(() => {
    scenarioRef.current = scenario;
  }, [scenario]);

  useEffect(() => {
    if (!enabled) return;
    const gen = createDemoGenerator();
    const now = Date.now();
    startAuto(now);
    const seed: Reading[] = [];
    for (let t = now - HISTORY_WINDOW_MS + DEMO_INTERVAL_MS; t <= now; t += DEMO_INTERVAL_MS) {
      seed.push(gen(t, "auto"));
    }
    const first = setTimeout(() => {
      reset();
      merge(seed);
    }, 0);
    const timer = setInterval(() => merge([gen(Date.now(), scenarioRef.current)]), DEMO_INTERVAL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [enabled, merge, reset]);

  return { rows, latest: rows[rows.length - 1] ?? null };
}
