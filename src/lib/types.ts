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
  /** Lamp A: the worse colour of the gutter (S3) and the inlet pipe (S2). hijau, kuning or merah. */
  lampu_a: string | null;
  /** Lamp B: from the water height in the infiltration pipe (S1). Null until S1 has been read once. */
  lampu_b: string | null;
  /** Rain that fell since the previous row (about one send interval), mm. Null without a gauge. */
  rain_mm: number | null;
  /** Rain intensity computed on the device, mm per hour. Null without a gauge or on the first row after boot. */
  rain_mm_per_jam: number | null;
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
