import { SENSOR_MAX } from "./config";
import { classify, LAMPS } from "./lamps";
import { scenarioAt, type ScenarioId } from "./scenarios";
import type { Reading } from "./types";

const MM_PER_TIP = 0.66;
const STEP_S = 5;
/** Per-step easing toward the scenario targets (time constant about 30 s). */
const EASE_S3 = 0.15;
const EASE_S2 = 0.2;
/** Infiltration: drain per step is min(cap, rate·level). */
const SOAK = { good: { rate: 0.12, cap: 3 }, poor: { rate: 0.03, cap: 0.6 } } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const noise = (amp: number) => (Math.random() * 2 - 1) * amp;
const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * Generator of plausible readings for simulation mode, one step every 5 s.
 * Each step eases the gutter (S3) and inlet (S2) toward the scenario's
 * targets; the infiltration pipe (S1) fills with the inflow and drains as the
 * scenario allows. State carries over when the scenario changes, so levels
 * move smoothly from where they are.
 */
export function createDemoGenerator() {
  let id = 1;
  let rain = 0;
  let carry = 0;
  let s3 = 0;
  let s2 = 0;
  let s1 = 4;

  return function next(t: number, scenario: ScenarioId): Reading {
    const { targets } = scenarioAt(scenario, t);
    const intensity = targets.rain > 0 ? Math.max(0, targets.rain + noise(targets.rain * 0.15)) : 0;

    // Tipping bucket: whole tips only.
    carry += (intensity * STEP_S) / 3600;
    const tips = Math.floor(carry / MM_PER_TIP);
    carry -= tips * MM_PER_TIP;
    rain += tips * MM_PER_TIP;

    s3 = clamp(s3 + (targets.s3 - s3) * EASE_S3, 0, SENSOR_MAX.s3_cm);
    s2 = clamp(s2 + (s3 * targets.pass - s2) * EASE_S2, 0, SENSOR_MAX.s2_cm);
    const soak = SOAK[targets.soak];
    s1 = clamp(s1 + s2 * targets.inflow - Math.min(soak.cap, soak.rate * s1), 0, SENSOR_MAX.s1_cm);

    const r3 = round(clamp(s3 + (s3 > 0.5 ? noise(0.2) : 0), 0, SENSOR_MAX.s3_cm));
    const r2 = round(clamp(s2 + (s2 > 0.3 ? noise(0.1) : 0), 0, SENSOR_MAX.s2_cm));
    const r1 = round(clamp(s1 + noise(0.3), 0, SENSOR_MAX.s1_cm));

    return {
      id: id++,
      created_at: new Date(t).toISOString(),
      s1_cm: r1,
      s2_cm: r2,
      s3_cm: r3,
      lampu_s1: classify(LAMPS.s1_cm, r1),
      lampu_s2: classify(LAMPS.s2_cm, r2),
      lampu_s3: classify(LAMPS.s3_cm, r3),
      rain_mm: round(rain, 2),
    };
  };
}
