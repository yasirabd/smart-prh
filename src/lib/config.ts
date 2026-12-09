import type { SensorKey } from "./types";

export interface SensorInfo {
  key: SensorKey;
  id: "S1" | "S2" | "S3";
  /** Top of the expected range in cm, used for bars, chart axes and the model. */
  max: number;
}

/** Expected water heights, 0 to this many cm. */
export const S1_MAX_CM = 85;
export const S2_MAX_CM = 8;
export const S3_MAX_CM = 15;

/**
 * Temporary correction added to s3_cm of every live row, in cm. The ESP32
 * still takes the empty gutter as 51 cm from the sensor; it should be 49 cm,
 * so its S3 heights read 2 cm too high. Set this back to 0 once the firmware
 * has S3_JARAK_KOSONG_CM = 49. Simulation rows are not corrected.
 */
export const S3_LEVEL_CORRECTION_CM = -2;

/**
 * Lamp thresholds in cm, the same as on the ESP32, which computes the colours.
 * Lamp A is the worse colour of the gutter (S3) and the inlet pipe (S2), where
 * higher water is better. Lamp B is the infiltration pipe (S1), where higher
 * water is worse. Here they draw the coloured bands on cards and charts.
 */
export const S3_YELLOW_CM = 4;
export const S3_GREEN_CM = 8;
export const S2_YELLOW_CM = 2;
export const S2_GREEN_CM = 4;
export const S1_YELLOW_CM = 35;
export const S1_RED_CM = 60;

/** In the order water flows: gutter, inlet pipe, infiltration pipe. Names are in i18n.ts. */
export const SENSORS: readonly SensorInfo[] = [
  { key: "s3_cm", id: "S3", max: S3_MAX_CM },
  { key: "s2_cm", id: "S2", max: S2_MAX_CM },
  { key: "s1_cm", id: "S1", max: S1_MAX_CM },
];

export const SENSOR_MAX: Record<SensorKey, number> = {
  s1_cm: S1_MAX_CM,
  s2_cm: S2_MAX_CM,
  s3_cm: S3_MAX_CM,
};

/** Seconds between two rows from the ESP32. Every device timing below derives from this. */
export const SEND_INTERVAL_S = 60;
export const DEVICE_INTERVAL_MS = SEND_INTERVAL_S * 1000;
/** History loaded, kept in memory and shown on the charts: 60 rows, an hour. */
export const HISTORY_WINDOW_MS = 60 * DEVICE_INTERVAL_MS;
/** No new row for this long shows the data-stopped warning: three send intervals. */
export const DATA_STOPPED_AFTER_S = 3 * SEND_INTERVAL_S;
export const DATA_STOPPED_AFTER_MS = DATA_STOPPED_AFTER_S * 1000;
/** Live data missing this long (or stale this long) switches the screen to simulation. */
export const FALLBACK_AFTER_MS = 15_000;
/** After Start session, wait this long for the first row: one and a half send intervals. */
export const FIRST_READING_WAIT_MS = 1.5 * DEVICE_INTERVAL_MS;
/** Refetch interval while Realtime is not connected: 30 s, half a send interval. */
export const POLL_INTERVAL_MS = DEVICE_INTERVAL_MS / 2;
/** Safety refetch interval while Realtime is connected. */
export const SAFETY_POLL_MS = DEVICE_INTERVAL_MS / 4;
/** Wait before trying to resubscribe to Realtime after a failure. */
export const RESUBSCRIBE_DELAY_MS = 5_000;
/** Request timeout for REST refetches. */
export const FETCH_TIMEOUT_MS = 8_000;
/** Most rows loaded on open: the history window five times over, in case rows arrive faster. */
export const INITIAL_LOAD_CAP = (5 * HISTORY_WINDOW_MS) / DEVICE_INTERVAL_MS;
/** Most rows kept in memory (demo mode makes one every 5 s). */
export const MEMORY_CAP = 800;
/** Rows shown in the technical page table. */
export const TABLE_ROWS = 50;
/** Rain per tip of the tipping bucket in the rain gauge (DFRobot SEN0575), mm. Simulation counts rain in whole tips. */
export const RAIN_MM_PER_TIP = 0.28;
/** Demo mode emits one row this often, faster than the ESP32 so the screen moves. */
export const DEMO_INTERVAL_MS = 5_000;
