import { RAIN_WINDOW_MS } from "./config";
import { isNum, rowTime } from "./format";
import type { Reading } from "./types";

export interface RainSummary {
  /** rain_mm of the newest row, or null. */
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
export function rainSummary(rows: readonly Reading[]): RainSummary {
  const newest = rows[rows.length - 1];
  if (!newest || !isNum(newest.rain_mm)) return { total: null, intensity: null };

  const total = newest.rain_mm;
  const tNew = rowTime(newest);
  // Allow 1 s of jitter in the device's send interval.
  const target = tNew - RAIN_WINDOW_MS + 1000;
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
      const rise = Math.max(0, total - r.rain_mm);
      return { total, intensity: (rise * 3_600_000) / span };
    }
  }
  return { total, intensity: null };
}
