export type LampColor = "hijau" | "kuning" | "merah";

/** One row of the Supabase `readings` table. */
export interface Reading {
  id: number;
  created_at: string;
  /** Water level in the infiltration pipe, cm. */
  s1_cm: number | null;
  /** Water level in the inlet pipe, cm. */
  s2_cm: number | null;
  /** Water level in the gutter, cm. */
  s3_cm: number | null;
  lampu_a: string | null;
  lampu_b: string | null;
  /** Total rainfall since the device was switched on, mm. */
  rain_mm: number | null;
}

export type ConnectionStatus =
  | "connecting"
  | "realtime"
  | "polling"
  | "offline"
  | "off"
  | "unconfigured";

export type SensorKey = "s1_cm" | "s2_cm" | "s3_cm";

/** One row of the Supabase `sessions` table: an exhibition run. */
export interface Session {
  id: number;
  started_at: string;
  ended_at: string | null;
}

export type SessionState = "unknown" | "active" | "none" | "unsupported";
