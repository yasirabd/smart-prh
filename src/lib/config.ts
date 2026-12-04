import type { SensorKey } from "./types";

export interface SensorInfo {
  key: SensorKey;
  id: "S1" | "S2" | "S3";
  name: string;
  /** Maximum level in cm, used for bars, chart axes and the model. */
  max: number;
}

export const SENSORS: readonly SensorInfo[] = [
  { key: "s1_cm", id: "S1", name: "Infiltration pipe", max: 140 },
  { key: "s2_cm", id: "S2", name: "Inlet pipe", max: 12 },
  { key: "s3_cm", id: "S3", name: "Gutter", max: 25 },
];

export const SENSOR_MAX: Record<SensorKey, number> = {
  s1_cm: 140,
  s2_cm: 12,
  s3_cm: 25,
};

/** History kept in memory and shown on the charts. */
export const HISTORY_WINDOW_MS = 10 * 60 * 1000;
/** No new row for longer than this shows the data-stopped warning. */
export const STALE_AFTER_MS = 20_000;
/** Refetch interval while Realtime is not connected. */
export const POLL_INTERVAL_MS = 2_000;
/** Safety refetch interval while Realtime is connected. */
export const SAFETY_POLL_MS = 15_000;
/** Wait before trying to resubscribe to Realtime after a failure. */
export const RESUBSCRIBE_DELAY_MS = 5_000;
/** Request timeout for REST refetches. */
export const FETCH_TIMEOUT_MS = 8_000;
/** Most rows loaded on open and kept in memory. */
export const INITIAL_LOAD_CAP = 300;
/** Rows shown in the technical page table. */
export const TABLE_ROWS = 50;
/** Demo mode emits one row this often (same as the ESP32). */
export const DEMO_INTERVAL_MS = 5_000;
/** Window for the rainfall intensity. */
export const RAIN_WINDOW_MS = 60_000;
