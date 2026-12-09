"use client";

import { useCallback, useMemo } from "react";
import { FALLBACK_AFTER_MS, FIRST_READING_WAIT_MS, HISTORY_WINDOW_MS, DATA_STOPPED_AFTER_MS } from "@/lib/config";
import { formatClock, rowTime } from "@/lib/format";
import { rainSummary } from "@/lib/rain";
import { scenarioAt, scenarioById, type PhaseKey, type Scenario, type ScenarioId } from "@/lib/scenarios";
import { useLocale } from "./useLocale";
import { useModePreference } from "./useModePreference";
import { useScenarioPreference } from "./useScenarioPreference";
import { useNow } from "./useNow";
import { useLiveReadings, useSimReadings } from "./useReadings";
import { useWakeLock } from "./useWakeLock";

export type Source = "live" | "simulation";
/** The scenario playing, with the Auto demo phase when there is one. */
export type ScenarioInfo = Scenario & { phase: PhaseKey | null };

/**
 * Everything both pages need. With mode "live", the screen shows simulation
 * when live data has been missing or stale for 15 s (90 s for the first row
 * of a new session), keeps retrying live, and
 * goes back to live as soon as a fresh row arrives.
 */
export function useDashboard() {
  const { t } = useLocale();
  const { mode, setMode, liveSince, liveAsked } = useModePreference();
  const live = useLiveReadings(mode === "live");
  const now = useNow(1000);
  useWakeLock();

  const liveLast = live.latest ? rowTime(live.latest) : null;
  // Live counts as good until it has been stale for DATA_STOPPED_AFTER_MS.
  const goodUntil = Math.max(liveSince, liveLast !== null ? liveLast + DATA_STOPPED_AFTER_MS : -Infinity);
  // A new session gets one device interval (plus slack) for its first row,
  // since the ESP32 sends only once a minute.
  const sessionStart = live.session ? Date.parse(live.session.started_at) : null;
  const deadline = Math.max(
    goodUntil + FALLBACK_AFTER_MS,
    !live.latest && sessionStart !== null ? sessionStart + FIRST_READING_WAIT_MS : -Infinity,
  );
  // Known to have no active session: no point waiting, unless the operator
  // just tapped Live. Then the Live screen stays up until the deadline, since
  // that is where a session is started.
  const noSession = live.sessionState === "none" && !(liveAsked && now < deadline);
  const fallback = mode === "live" && (!live.configured || noSession || now >= deadline);
  const source: Source = mode === "simulation" || fallback ? "simulation" : "live";

  // A fallback from Live plays Auto demo. Picking another scenario there is a
  // choice of Simulation mode, so the screen stops going back to live by itself.
  const { scenario: chosen, setScenario: saveScenario } = useScenarioPreference();
  const scenario: ScenarioId = mode === "simulation" ? chosen : "auto";
  const setScenario = useCallback(
    (next: ScenarioId) => {
      saveScenario(next);
      if (mode !== "simulation" && next !== "auto") setMode("simulation");
    },
    [mode, saveScenario, setMode],
  );
  const sim = useSimReadings(source === "simulation", scenario);
  const scenarioInfo: ScenarioInfo = { ...scenarioById(scenario), phase: scenarioAt(scenario, now).phase };

  let fallbackReason: string | null = null;
  if (fallback) {
    if (!live.configured) fallbackReason = t.fallback.notConfigured;
    else if (live.sessionState === "none") fallbackReason = t.fallback.noSession;
    else if (live.error && !live.latest) fallbackReason = t.fallback.unreachable(live.error);
    else if (!live.latest && live.session)
      fallbackReason = t.fallback.waitingFirst(formatClock(Date.parse(live.session.started_at)));
    else if (!live.latest) fallbackReason = t.fallback.noRows;
    else if (liveLast !== null) fallbackReason = t.fallback.stopped(formatClock(liveLast));
  }

  const shown = source === "live" ? live : sim;
  const rows = shown.rows;
  const latest = shown.latest;
  const lastTime = latest ? rowTime(latest) : null;
  const stale = source === "live" && lastTime !== null && now - lastTime > DATA_STOPPED_AFTER_MS;
  const loaded = source === "live" ? live.attempted : sim.rows.length > 0;
  // Charts redraw their time axis every 5 s rather than every second.
  const chartNow = Math.floor(now / 5000) * 5000;
  // Rainfall covers the same range as the charts: the last 60 minutes.
  const hourRain = useMemo(() => rainSummary(rows, chartNow - HISTORY_WINDOW_MS), [rows, chartNow]);
  // Simulation counts its total from the moment it started, so the figure only
  // grows while it runs. Live sums the last 60 minutes.
  const rain = source === "simulation" ? { ...hourRain, total: sim.rainSinceStart } : hourRain;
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
    /** Scenario shown while simulating, with the Auto demo phase. */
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
    /** Start of the active session shown on screen, for the chart axis. */
    sessionSince: source === "live" && live.session ? Date.parse(live.session.started_at) : null,
  };
}
