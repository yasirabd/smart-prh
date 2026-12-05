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
import { getSupabase } from "@/lib/supabase";
import type { ConnectionStatus, Reading } from "@/lib/types";

export interface ReadingsState {
  /** Rows in memory, oldest first. */
  rows: Reading[];
  latest: Reading | null;
  status: ConnectionStatus;
  /** True once the first load finished (even if it returned no rows). */
  loaded: boolean;
  error: string | null;
  demo: boolean;
}

/**
 * Loads the recent history once, then keeps it current through Supabase
 * Realtime, falling back to refetching every 2 s. Rows are merged by id and
 * anything older than 60 minutes before the newest row is dropped (the newest
 * 50 are always kept for the technical table).
 */
export function useReadings(demo: boolean): ReadingsState {
  const configured = getSupabase() !== null;
  const [rows, setRows] = useState<Reading[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<ConnectionStatus>("connecting");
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

  // Demo mode: generated data, never touches Supabase.
  useEffect(() => {
    if (!demo) return;
    mapRef.current.clear();
    const gen = createDemoGenerator();
    const now = Date.now();
    const seed: Reading[] = [];
    for (let t = now - HISTORY_WINDOW_MS + DEMO_INTERVAL_MS; t <= now; t += DEMO_INTERVAL_MS) {
      seed.push(gen(t));
    }
    const first = setTimeout(() => {
      merge(seed);
      setLoaded(true);
    }, 0);
    const timer = setInterval(() => merge([gen(Date.now())]), DEMO_INTERVAL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [demo, merge]);

  // Live mode.
  useEffect(() => {
    if (demo) return;
    const sb = getSupabase();
    if (!sb) return;

    let disposed = false;
    let channel: RealtimeChannel | null = null;
    let subscribed = false;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let fetching = false;

    const refreshStatus = () => {
      if (disposed) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) setLiveStatus("offline");
      else setLiveStatus(subscribed ? "realtime" : "polling");
    };

    const fetchLatest = async (limit: number) => {
      if (fetching) return;
      fetching = true;
      try {
        const { data, error: err } = await sb
          .from("readings")
          .select("*")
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
        setLoaded(true);
      } catch (e) {
        if (!disposed) setError(e instanceof Error ? e.message : "Could not load data");
      } finally {
        fetching = false;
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
          if (r) merge([r]);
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
    };
  }, [demo, merge]);

  const status: ConnectionStatus = demo ? "demo" : configured ? liveStatus : "unconfigured";
  return {
    rows,
    latest: rows[rows.length - 1] ?? null,
    status,
    loaded: loaded || (!demo && !configured),
    error,
    demo,
  };
}
