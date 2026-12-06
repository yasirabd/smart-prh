import { RAIN_WINDOW_MS } from "./config";
import { isNum, rowTime } from "./format";
import type { Reading } from "./types";

export interface RainSummary {
  /** Rain since the session start (or since switch-on without a baseline), or null. */
  total: number | null;
  /** mm per hour over the last 60 seconds, or null when not yet known. */
  intensity: number | null;
}

/**
 * Rows must be sorted oldest first.
 *
 * Intensity is the rise in rain_mm between the newest row and the row about
 * 60 seconds earlier, scaled to an hour. If rain_mm dropped inside that window
 * the device restarted, so intensity stays unknown until 60 seconds of new
 * data exist.
 */
export function rainSummary(rows: readonly Reading[], baseline: number | null = null): RainSummary {
  const newest = rows[rows.length - 1];
  if (!newest || !isNum(newest.rain_mm)) return { total: null, intensity: null };

  const sinceOn = newest.rain_mm;
  // rain_mm counts from switch-on. Subtract the session's first value; if the
  // device restarted since (value dropped), count from the restart instead.
  const total = baseline !== null && sinceOn >= baseline ? sinceOn - baseline : sinceOn;
  const tNew = rowTime(newest);
  // Allow 5 s of jitter in the device's send interval.
  const target = tNew - RAIN_WINDOW_MS + 5000;
  let later = total;

  for (let i = rows.length - 2; i >= 0; i--) {
    const r = rows[i];
    if (!isNum(r.rain_mm)) continue;
    if (r.rain_mm > later) return { total, intensity: null }; // restart
    later = r.rain_mm;
    const t = rowTime(r);
    if (t <= target) {
      const span = tNew - t;
      if (span <= 0) return { total, intensity: null };
      const rise = Math.max(0, sinceOn - r.rain_mm);
      return { total, intensity: (rise * 3_600_000) / span };
    }
  }
  return { total, intensity: null };
}
