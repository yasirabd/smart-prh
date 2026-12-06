"use client";

import { useMemo } from "react";
import { FALLBACK_AFTER_MS, FIRST_READING_WAIT_MS, STALE_AFTER_MS } from "@/lib/config";
import { formatClock, rowTime } from "@/lib/format";
import { rainSummary } from "@/lib/rain";
import { scenarioAt, scenarioById, type ScenarioId } from "@/lib/scenarios";
import { useModePreference } from "./useModePreference";
import { useScenarioPreference } from "./useScenarioPreference";
import { useNow } from "./useNow";
import { useLiveReadings, useSimReadings } from "./useReadings";
import { useWakeLock } from "./useWakeLock";

export type Source = "live" | "simulation";

/**
 * Everything both pages need. With mode "live", the screen shows simulation
 * when live data has been missing or stale for 15 s (90 s for the first row
 * of a new session), keeps retrying live, and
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
  // A new session gets one device interval (plus slack) for its first row,
  // since the ESP32 sends only once a minute.
  const sessionStart = live.session ? Date.parse(live.session.started_at) : null;
  const deadline = Math.max(
    goodUntil + FALLBACK_AFTER_MS,
    !live.latest && sessionStart !== null ? sessionStart + FIRST_READING_WAIT_MS : -Infinity,
  );
  // Known to have no active session: no point waiting.
  const fallback =
    mode === "live" &&
    (!live.configured || live.sessionState === "none" || now >= deadline);
  const source: Source = mode === "simulation" || fallback ? "simulation" : "live";

  // Scenarios are the operator's choice only in Simulation mode; a fallback
  // from Live always plays Auto demo.
  const { scenario: chosen, setScenario } = useScenarioPreference();
  const scenario: ScenarioId = mode === "simulation" ? chosen : "auto";
  const sim = useSimReadings(source === "simulation", scenario);
  // In Auto demo, `phase` and `text` describe the phase playing now.
  const { phase, text } = scenarioAt(scenario, now);
  const scenarioInfo = { ...scenarioById(scenario), phase, text };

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
      ? Math.max(0, Math.ceil((deadline - now) / 1000))
      : null;

  return {
    mode,
    setMode,
    source,
    scenario,
    setScenario,
    /** Scenario shown while simulating, with the Auto demo phase name. */
    scenarioInfo,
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
