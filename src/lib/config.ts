import type { SensorKey } from "./types";

export interface SensorInfo {
  key: SensorKey;
  id: "S1" | "S2" | "S3";
  /** Top of the lamp ranges in cm (measured on the model), used for bars and chart axes. */
  max: number;
}

/** In the order water flows: gutter, inlet pipe, infiltration pipe. Names are in i18n.ts. */
export const SENSORS: readonly SensorInfo[] = [
  { key: "s3_cm", id: "S3", max: 15 },
  { key: "s2_cm", id: "S2", max: 6 },
  { key: "s1_cm", id: "S1", max: 85 },
];

export const SENSOR_MAX: Record<SensorKey, number> = {
  s1_cm: 85,
  s2_cm: 6,
  s3_cm: 15,
};

/** The ESP32 sends one row per minute. */
export const DEVICE_INTERVAL_MS = 60_000;
/** History kept in memory and shown on the charts (about 60 rows). */
export const HISTORY_WINDOW_MS = 60 * 60 * 1000;
/** No new row for longer than this shows the data-stopped warning: two missed rows plus slack. */
export const STALE_AFTER_MS = 150_000;
/** Live data missing this long (or stale this long) switches the screen to simulation. */
export const FALLBACK_AFTER_MS = 15_000;
/** After Start session, wait this long for the first row: one device interval plus slack. */
export const FIRST_READING_WAIT_MS = DEVICE_INTERVAL_MS + 30_000;
/** Refetch interval while Realtime is not connected. */
export const POLL_INTERVAL_MS = 2_000;
/** Safety refetch interval while Realtime is connected. */
export const SAFETY_POLL_MS = 15_000;
/** Wait before trying to resubscribe to Realtime after a failure. */
export const RESUBSCRIBE_DELAY_MS = 5_000;
/** Request timeout for REST refetches. */
export const FETCH_TIMEOUT_MS = 8_000;
/** Most rows loaded on open. */
export const INITIAL_LOAD_CAP = 300;
/** Most rows kept in memory (demo mode makes one every 5 s). */
export const MEMORY_CAP = 800;
/** Rows shown in the technical page table. */
export const TABLE_ROWS = 50;
/** Demo mode emits one row this often, faster than the ESP32 so the screen moves. */
export const DEMO_INTERVAL_MS = 5_000;
/** Window for the rainfall intensity. */
export const RAIN_WINDOW_MS = 60_000;
