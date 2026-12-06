import type { LampColor, Reading, SensorKey } from "./types";

/**
 * One lamp per sensor. The ESP32 computes the colours (main_program.ino) and
 * sends them as lampu_s1..lampu_s3; the same thresholds live here so the
 * dashboard can colour rows that have no lamp value (older rows, a missing
 * column) and draw the colour zones on bars and charts.
 */
export interface LampInfo {
  key: SensorKey;
  column: "lampu_s1" | "lampu_s2" | "lampu_s3";
  title: string;
  /** "rising": more water is better (S2, S3). "falling": more water is worse (S1). */
  better: "higher" | "lower";
  /** Level in cm where yellow starts and where green (higher) or red (lower) starts. */
  yellowAt: number;
  otherAt: number;
  text: Record<LampColor, string>;
}

export const LAMPS: Record<SensorKey, LampInfo> = {
  s3_cm: {
    key: "s3_cm",
    column: "lampu_s3",
    title: "Water source",
    better: "higher",
    yellowAt: 6,
    otherAt: 12,
    text: {
      hijau: "Water source present",
      kuning: "Little water in the gutter",
      merah: "No water source",
    },
  },
  s2_cm: {
    key: "s2_cm",
    column: "lampu_s2",
    title: "Inflow",
    better: "higher",
    yellowAt: 2,
    otherAt: 4,
    text: {
      hijau: "Water is flowing in",
      kuning: "Little water flowing in",
      merah: "No water flowing in",
    },
  },
  s1_cm: {
    key: "s1_cm",
    column: "lampu_s1",
    title: "Infiltration",
    better: "lower",
    yellowAt: 35,
    otherAt: 60,
    text: {
      hijau: "Horizontal pipe infiltrates well",
      kuning: "Infiltration is slowing",
      merah: "Horizontal pipe infiltrates poorly",
    },
  },
};

export const COLOR_NAME: Record<LampColor, string> = {
  hijau: "Green",
  kuning: "Yellow",
  merah: "Red",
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
