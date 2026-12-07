import type { LampColor, Reading, SensorKey } from "./types";

/**
 * One lamp per sensor. The thresholds are the ESP32's (main_program.ino).
 * That program drives two lamps and sends lampu_a and lampu_b, so the
 * dashboard colours each sensor from its level here; a row that does carry
 * lampu_s1..lampu_s3 uses those values. The thresholds also draw the colour
 * zones on bars and charts. What each colour means, in words, is in i18n.ts.
 */
export interface LampInfo {
  key: SensorKey;
  column: "lampu_s1" | "lampu_s2" | "lampu_s3";
  /** "rising": more water is better (S2, S3). "falling": more water is worse (S1). */
  better: "higher" | "lower";
  /** Level in cm where yellow starts and where green (higher) or red (lower) starts. */
  yellowAt: number;
  otherAt: number;
}

export const LAMPS: Record<SensorKey, LampInfo> = {
  s3_cm: {
    key: "s3_cm",
    column: "lampu_s3",
    better: "higher",
    yellowAt: 5,
    otherAt: 10,
  },
  s2_cm: {
    key: "s2_cm",
    column: "lampu_s2",
    better: "higher",
    yellowAt: 2,
    otherAt: 4,
  },
  s1_cm: {
    key: "s1_cm",
    column: "lampu_s1",
    better: "lower",
    yellowAt: 35,
    otherAt: 60,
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

/** Lamp colour of a row: the value the ESP32 sent, or one computed from the level. */
export function lampOf(row: Reading | null | undefined, key: SensorKey): LampColor | null {
  if (!row) return null;
  const lamp = LAMPS[key];
  return parseLamp(row[lamp.column]) ?? classify(lamp, row[key]);
}

/** Colour zones from 0 to `max`, bottom up, for bars and charts. */
export function zones(key: SensorKey, max: number): { from: number; to: number; color: LampColor }[] {
  const l = LAMPS[key];
  const order: LampColor[] = l.better === "higher" ? ["merah", "kuning", "hijau"] : ["hijau", "kuning", "merah"];
  const cuts = [0, l.yellowAt, l.otherAt, max];
  return order.map((color, i) => ({ from: cuts[i], to: Math.max(cuts[i], cuts[i + 1]), color }));
}
