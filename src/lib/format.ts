import { S3_LEVEL_CORRECTION_CM } from "./config";
import type { Reading } from "./types";

export function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

/** A height plus a correction, never below 0 cm; null stays null. Rounded to 0.1 cm to avoid float noise. */
function corrected(cm: number | null, by: number): number | null {
  if (cm === null || by === 0) return cm;
  return Math.max(0, Math.round((cm + by) * 10) / 10);
}

/** Milliseconds since epoch of a row's created_at. */
export function rowTime(r: Pick<Reading, "created_at">): number {
  return Date.parse(r.created_at);
}

export function formatValue(v: number | null | undefined, digits = 1): string {
  return isNum(v) ? v.toFixed(digits) : "—";
}

export function formatClock(t: number, withSeconds = true): string {
  return new Date(t).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
    hour12: false,
  });
}

export function formatDateTime(t: number, tag?: string): string {
  const d = new Date(t);
  return `${d.toLocaleDateString(tag, {
    day: "2-digit",
    month: "short",
  })} ${formatClock(t)}`;
}

/** Coerce a row from Supabase into the expected shape. */
export function normalizeReading(raw: Record<string, unknown>): Reading | null {
  const id = toNum(raw.id);
  const created = typeof raw.created_at === "string" ? raw.created_at : null;
  if (id === null || !created || Number.isNaN(Date.parse(created))) return null;
  return {
    id,
    created_at: created,
    s1_cm: toNum(raw.s1_cm),
    s2_cm: toNum(raw.s2_cm),
    s3_cm: corrected(toNum(raw.s3_cm), S3_LEVEL_CORRECTION_CM),
    lampu_a: typeof raw.lampu_a === "string" ? raw.lampu_a : null,
    lampu_b: typeof raw.lampu_b === "string" ? raw.lampu_b : null,
    rain_mm: toNum(raw.rain_mm),
    rain_mm_per_jam: toNum(raw.rain_mm_per_jam),
  };
}
