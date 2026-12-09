import { DEMO_INTERVAL_MS, DEVICE_INTERVAL_MS, RAIN_MM_PER_TIP, SENSOR_MAX } from "./config";
import { classify, LAMPS, worse } from "./lamps";
import { scenarioAt, type ScenarioId } from "./scenarios";
import type { Reading } from "./types";

const STEP_S = DEMO_INTERVAL_MS / 1000;
/** Per-step easing toward the scenario targets (time constant about 30 s). */
const EASE_S3 = 0.15;
const EASE_S2 = 0.2;
/** Infiltration: drain per step is min(cap, rate·level). */
const SOAK = { good: { rate: 0.12, cap: 3 }, poor: { rate: 0.03, cap: 0.6 } } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const noise = (amp: number) => (Math.random() * 2 - 1) * amp;
const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * Generator of plausible readings for simulation mode, one step every 5 s:
 * faster than the device, with the same row shape and the device's formulas.
 * - Heights are rounded to 0.1 cm, as the ESP32 sends them.
 * - lampu_a is the worse colour of S3 and S2, lampu_b the colour of S1, with
 *   the device's thresholds.
 * - Rain comes from a tipping bucket: whole tips of RAIN_MM_PER_TIP mm.
 *   rain_mm is the rain since the previous row (one step), so the rows of an
 *   hour add up to that hour's rain. rain_mm_per_jam is, as on the device, the
 *   rain of the last minute times 60; the first row has none, like the first
 *   row after the device boots.
 * Each step eases the gutter (S3) and inlet (S2) toward the scenario's
 * targets; the infiltration pipe (S1) fills with the inflow and drains as the
 * scenario allows. State carries over when the scenario changes, so levels
 * move smoothly from where they are.
 */
export function createDemoGenerator() {
  let id = 1;
  let s3 = 0;
  let s2 = 0;
  let s1 = 4;
  /** Fraction of a tip collected but not tipped yet, mm. */
  let bucket = 0;
  /** Times and tip counts of recent steps, for the rain of the last minute. */
  let recent: { t: number; tips: number }[] = [];
  let first = true;

  return function next(t: number, scenario: ScenarioId): Reading {
    const { targets } = scenarioAt(scenario, t);
    const intensity = targets.rain > 0 ? Math.max(0, targets.rain + noise(targets.rain * 0.15)) : 0;

    s3 = clamp(s3 + (targets.s3 - s3) * EASE_S3, 0, SENSOR_MAX.s3_cm);
    s2 = clamp(s2 + (s3 * targets.pass - s2) * EASE_S2, 0, SENSOR_MAX.s2_cm);
    const soak = SOAK[targets.soak];
    s1 = clamp(s1 + s2 * targets.inflow - Math.min(soak.cap, soak.rate * s1), 0, SENSOR_MAX.s1_cm);

    const r3 = round(clamp(s3 + (s3 > 0.5 ? noise(0.2) : 0), 0, SENSOR_MAX.s3_cm));
    const r2 = round(clamp(s2 + (s2 > 0.3 ? noise(0.1) : 0), 0, SENSOR_MAX.s2_cm));
    const r1 = round(clamp(s1 + noise(0.3), 0, SENSOR_MAX.s1_cm));

    // Tipping bucket: rain collects and tips in whole steps of RAIN_MM_PER_TIP.
    bucket += (intensity * STEP_S) / 3600;
    const tips = Math.floor(bucket / RAIN_MM_PER_TIP);
    bucket -= tips * RAIN_MM_PER_TIP;
    recent = recent.filter((r) => r.t > t - DEVICE_INTERVAL_MS);
    recent.push({ t, tips });
    const minuteRain = recent.reduce((sum, r) => sum + r.tips, 0) * RAIN_MM_PER_TIP;
    // Device: rain since its previous row × 3 600 000 / ms since that row; one row a minute makes it × 60.
    const perHour = first ? null : round((minuteRain * 3_600_000) / DEVICE_INTERVAL_MS);
    first = false;

    return {
      id: id++,
      created_at: new Date(t).toISOString(),
      s1_cm: r1,
      s2_cm: r2,
      s3_cm: r3,
      lampu_a: worse(classify(LAMPS.s3_cm, r3), classify(LAMPS.s2_cm, r2)),
      lampu_b: classify(LAMPS.s1_cm, r1),
      rain_mm: round(tips * RAIN_MM_PER_TIP, 2),
      rain_mm_per_jam: perHour,
    };
  };
}
