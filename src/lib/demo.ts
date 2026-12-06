import { classify, LAMPS } from "./lamps";
import type { Reading } from "./types";

const MM_PER_TIP = 0.66;
const CYCLE_S = 720; // one rain shower + dry spell
const RAIN_S = 420;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const noise = (amp: number) => (Math.random() * 2 - 1) * amp;
const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * Generator of plausible readings for simulation mode, one step every 5 s.
 * Showers come and go, so the gutter and inlet lamps change colour. Every
 * third shower the inlet is blocked (gutter green, inlet red); every third
 * shower the horizontal pipe infiltrates poorly (infiltration yellow, then red).
 */
export function createDemoGenerator() {
  let id = 1;
  let rain = 0;
  let carry = 0;
  let s1 = 12;
  let started = false;

  return function next(t: number): Reading {
    const sec = t / 1000;
    const phase = sec % CYCLE_S;
    const cycle = Math.floor(sec / CYCLE_S);
    const raining = phase < RAIN_S;
    const intensity = raining ? 35 + 45 * Math.sin((Math.PI * phase) / RAIN_S) : 0;
    const blocked = cycle % 3 === 1;
    const poor = cycle % 3 === 2;

    // Tipping bucket: whole tips only.
    carry += (intensity * 5) / 3600;
    const tips = Math.floor(carry / MM_PER_TIP);
    carry -= tips * MM_PER_TIP;
    rain += tips * MM_PER_TIP;

    const s3 = clamp((intensity / 80) * 18 + (blocked && raining ? 3 : 0) + noise(0.3), 0, 24);
    const s2 = clamp(blocked ? s3 * 0.06 + noise(0.1) : s3 * 0.33 + noise(0.15), 0, 8);
    if (!started) {
      started = true;
    } else {
      const drain = poor ? 0.3 + s1 * 0.008 : 1.5 + s1 * 0.04;
      s1 = clamp(s1 + s2 * 0.45 - drain + noise(0.3), 0, 95);
    }

    return {
      id: id++,
      created_at: new Date(t).toISOString(),
      s1_cm: round(s1),
      s2_cm: round(s2),
      s3_cm: round(s3),
      lampu_s1: classify(LAMPS.s1_cm, round(s1)),
      lampu_s2: classify(LAMPS.s2_cm, round(s2)),
      lampu_s3: classify(LAMPS.s3_cm, round(s3)),
      rain_mm: round(rain, 2),
    };
  };
}
