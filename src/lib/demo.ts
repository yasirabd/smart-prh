import type { LampColor, Reading } from "./types";

const MM_PER_TIP = 0.66;
const CYCLE_S = 720; // one rain shower + dry spell
const RAIN_S = 420;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const noise = (amp: number) => (Math.random() * 2 - 1) * amp;
const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * Generator of plausible readings for demo mode. Every third shower the inlet
 * pipe is "blocked" so that every lamp colour shows up within a few minutes.
 */
export function createDemoGenerator() {
  let id = 1;
  let rain = 0;
  let carry = 0;
  let s1 = 25;
  let started = false;

  return function next(t: number): Reading {
    const sec = t / 1000;
    const phase = sec % CYCLE_S;
    const cycle = Math.floor(sec / CYCLE_S);
    const raining = phase < RAIN_S;
    const intensity = raining ? 35 + 45 * Math.sin((Math.PI * phase) / RAIN_S) : 0;
    const blocked = cycle % 3 === 2;

    // Tipping bucket: whole tips only.
    carry += (intensity * 5) / 3600;
    const tips = Math.floor(carry / MM_PER_TIP);
    carry -= tips * MM_PER_TIP;
    rain += tips * MM_PER_TIP;

    const s3 = clamp((intensity / 80) * 17 + (blocked && raining ? 6 : 0) + noise(0.4), 0, 25);
    const s2 = clamp(blocked ? s3 * 0.1 + noise(0.1) : s3 * 0.42 + noise(0.2), 0, 12);
    if (!started) {
      started = true;
    } else {
      s1 = clamp(s1 + s2 * 0.9 - (1.5 + s1 * 0.04) + noise(0.3), 0, 140);
    }

    let lampA: LampColor = "hijau";
    if (s3 > 18 && s2 < 3) lampA = "merah";
    else if (s3 > 12 && s2 < 5) lampA = "kuning";

    let lampB: LampColor = "hijau";
    if (s1 > 115) lampB = "merah";
    else if (s1 > 80) lampB = "kuning";

    return {
      id: id++,
      created_at: new Date(t).toISOString(),
      s1_cm: round(s1),
      s2_cm: round(s2),
      s3_cm: round(s3),
      lampu_a: lampA,
      lampu_b: lampB,
      rain_mm: round(rain, 2),
    };
  };
}
