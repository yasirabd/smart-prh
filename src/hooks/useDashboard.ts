"use client";

import { useMemo } from "react";
import { FALLBACK_AFTER_MS, STALE_AFTER_MS } from "@/lib/config";
import { formatClock, rowTime } from "@/lib/format";
import { rainSummary } from "@/lib/rain";
import { useModePreference } from "./useModePreference";
import { useNow } from "./useNow";
import { useLiveReadings, useSimReadings } from "./useReadings";
import { useWakeLock } from "./useWakeLock";

export type Source = "live" | "simulation";

/**
 * Everything both pages need. With mode "live", the screen shows simulation
 * when live data has been missing or stale for 15 s, keeps retrying live, and
 * goes back to live as soon as a fresh row arrives.
 */
export function useDashboard() {
  const { mode, setMode, liveSince } = useModePreference();
  const live = useLiveReadings(mode === "live");
  const now = useNow(1000);
  useWakeLock();

  const liveLast = live.latest ? rowTime(live.latest) : null;
  // Live counts as good until it has been stale for STALE_AFTER_MS.
  const goodUntil = Math.max(liveSince, liveLast !== null ? liveLast + STALE_AFTER_MS : -Infinity);
  // Known to have no active session: no point waiting.
  const fallback =
    mode === "live" &&
    (!live.configured || live.sessionState === "none" || now - goodUntil >= FALLBACK_AFTER_MS);
  const source: Source = mode === "simulation" || fallback ? "simulation" : "live";

  const sim = useSimReadings(source === "simulation");

  let fallbackReason: string | null = null;
  if (fallback) {
    if (!live.configured) fallbackReason = "Supabase is not configured.";
    else if (live.sessionState === "none") fallbackReason = "No active session. Press Start session to show live data.";
    else if (live.error && !live.latest) fallbackReason = `Cannot reach Supabase: ${live.error}`;
    else if (!live.latest && live.session)
      fallbackReason = `Session started at ${formatClock(Date.parse(live.session.started_at))}; waiting for the first reading.`;
    else if (!live.latest) fallbackReason = "No rows in the readings table yet.";
    else if (liveLast !== null) fallbackReason = `Live data stopped at ${formatClock(liveLast)}.`;
  }

  const shown = source === "live" ? live : sim;
  const rows = shown.rows;
  const latest = shown.latest;
  const lastTime = latest ? rowTime(latest) : null;
  const stale = source === "live" && lastTime !== null && now - lastTime > STALE_AFTER_MS;
  const loaded = source === "live" ? live.attempted : sim.rows.length > 0;
  const baseline = source === "live" && live.sessionState === "active" ? live.rainBaseline : null;
  const rain = useMemo(() => rainSummary(rows, baseline), [rows, baseline]);
  // Charts redraw their time axis every 5 s rather than every second.
  const chartNow = Math.floor(now / 5000) * 5000;
  // Seconds left before the screen falls back to simulation (while waiting).
  const fallbackIn =
    mode === "live" && source === "live" && !latest
      ? Math.max(0, Math.ceil((goodUntil + FALLBACK_AFTER_MS - now) / 1000))
      : null;

  return {
    mode,
    setMode,
    source,
    fallbackReason,
    fallbackIn,
    live,
    rows,
    latest,
    loaded,
    now,
    chartNow,
    lastTime,
    stale,
    rain,
    rainSinceSession: baseline !== null,
    /** Start of the active session shown on screen, for the chart axis. */
    sessionSince: source === "live" && live.session ? Date.parse(live.session.started_at) : null,
  };
}
