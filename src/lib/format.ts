import type { Reading } from "./types";

export function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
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

export function formatDateTime(t: number): string {
  const d = new Date(t);
  return `${d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
  })} ${formatClock(t)}`;
}

export function formatAgo(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 2) return "just now";
  if (s < 60) return `${s} seconds ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return m === 1 ? "1 minute ago" : `${m} minutes ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? "1 hour ago" : `${h} hours ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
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
    s3_cm: toNum(raw.s3_cm),
    lampu_s1: typeof raw.lampu_s1 === "string" ? raw.lampu_s1 : null,
    lampu_s2: typeof raw.lampu_s2 === "string" ? raw.lampu_s2 : null,
    lampu_s3: typeof raw.lampu_s3 === "string" ? raw.lampu_s3 : null,
    rain_mm: toNum(raw.rain_mm),
  };
}
