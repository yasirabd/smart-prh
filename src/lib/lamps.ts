import {
  S1_RED_CM,
  S1_YELLOW_CM,
  S2_GREEN_CM,
  S2_YELLOW_CM,
  S3_GREEN_CM,
  S3_YELLOW_CM,
} from "./config";
import type { LampColor, Reading, SensorKey } from "./types";

/**
 * One lamp per sensor on screen; the ESP32 drives two. Lamp B is S1 alone, so
 * S1 shows the lampu_b the device sent. Lamp A is the worse colour of S3 and
 * S2, which cannot be split back into two, so S3 and S2 are coloured from
 * their levels with the device's thresholds below. The thresholds also draw
 * the colour zones on bars and charts. What each colour means, in words, is in
 * i18n.ts.
 */
export interface LampInfo {
  key: SensorKey;
  /** "rising": more water is better (S2, S3). "falling": more water is worse (S1). */
  better: "higher" | "lower";
  /** Level in cm where yellow starts and where green (higher) or red (lower) starts. */
  yellowAt: number;
  otherAt: number;
}

export const LAMPS: Record<SensorKey, LampInfo> = {
  s3_cm: {
    key: "s3_cm",
    better: "higher",
    yellowAt: S3_YELLOW_CM,
    otherAt: S3_GREEN_CM,
  },
  s2_cm: {
    key: "s2_cm",
    better: "higher",
    yellowAt: S2_YELLOW_CM,
    otherAt: S2_GREEN_CM,
  },
  s1_cm: {
    key: "s1_cm",
    better: "lower",
    yellowAt: S1_YELLOW_CM,
    otherAt: S1_RED_CM,
  },
};

export const COLOR_VAR: Record<LampColor, string> = {
  hijau: "var(--lamp-green)",
  kuning: "var(--lamp-yellow)",
  merah: "var(--lamp-red)",
};

export function parseLamp(value: unknown): LampColor | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return v === "hijau" || v === "kuning" || v === "merah" ? v : null;
}

/** Colour for a level, with the ESP32's thresholds. */
export function classify(lamp: LampInfo, cm: number | null | undefined): LampColor | null {
  if (cm === null || cm === undefined || !Number.isFinite(cm)) return null;
  if (lamp.better === "higher") return cm >= lamp.otherAt ? "hijau" : cm >= lamp.yellowAt ? "kuning" : "merah";
  return cm >= lamp.otherAt ? "merah" : cm >= lamp.yellowAt ? "kuning" : "hijau";
}

const RANK: Record<LampColor, number> = { hijau: 0, kuning: 1, merah: 2 };

/** The worse of two colours, as the device picks lamp A. Null when either is unknown. */
export function worse(a: LampColor | null, b: LampColor | null): LampColor | null {
  if (a === null || b === null) return null;
  return RANK[a] >= RANK[b] ? a : b;
}

/** Lamp colour of a sensor in a row: lampu_b for S1 when the device sent it, else from the level. */
export function lampOf(row: Reading | null | undefined, key: SensorKey): LampColor | null {
  if (!row) return null;
  const sent = key === "s1_cm" ? parseLamp(row.lampu_b) : null;
  return sent ?? classify(LAMPS[key], row[key]);
}

/** Colour zones from 0 to `max`, bottom up, for bars and charts. */
export function zones(key: SensorKey, max: number): { from: number; to: number; color: LampColor }[] {
  const l = LAMPS[key];
  const order: LampColor[] = l.better === "higher" ? ["merah", "kuning", "hijau"] : ["hijau", "kuning", "merah"];
  const cuts = [0, l.yellowAt, l.otherAt, max];
  return order.map((color, i) => ({ from: cuts[i], to: Math.max(cuts[i], cuts[i + 1]), color }));
}
