import { isNum, rowTime } from "./format";
import type { Reading } from "./types";

export interface RainSummary {
  /** Sum of rain_mm over the rows in the history range, mm. Null when no row there has a value. */
  total: number | null;
  /** rain_mm_per_jam of the newest row, mm per hour. Null when the device did not send one. */
  intensity: number | null;
}

/**
 * Rows must be sorted oldest first. `from` is the start of the history range
 * on screen. Each row's rain_mm is the rain since the previous row, so the
 * total is their sum; a null counts as 0 inside the sum. Intensity is the
 * device's own figure and is never worked out here.
 */
export function rainSummary(rows: readonly Reading[], from: number): RainSummary {
  let total: number | null = null;
  for (const r of rows) {
    if (rowTime(r) < from || !isNum(r.rain_mm)) continue;
    total = (total ?? 0) + r.rain_mm;
  }
  const newest = rows[rows.length - 1];
  return { total, intensity: newest && isNum(newest.rain_mm_per_jam) ? newest.rain_mm_per_jam : null };
}
