import type { LampColor } from "@/lib/types";

/**
 * Model geometry in centimetres, side view: x to the right, y up, floor at
 * y = 0. Taken from a photo of the physical model and the ESP32 thresholds,
 * so the numbers are close but not measured: edit them to match.
 *
 * Left to right, as in the photo:
 * - Gutter (talang): a closed box on a rack, fed at its left end by the pump
 *   hose. Its S3 standpipe sits on top, so above the box the level rises in
 *   the standpipe.
 * - Upper pipe from the S3 standpipe to the S2 standpipe.
 * - Inlet pipe from the gutter's right end, past the S2 standpipe, into the
 *   infiltration pipe at the inlet mouth.
 * - Infiltration pipe (S1), standing in the infiltration box. At its foot a
 *   horizontal perforated pipe lies in the box.
 * - Under the rack: the reservoir with the pump. The box drains back into it.
 *
 * Each sensor level is measured from the bottom of its own vessel: S3 from the
 * gutter floor, S2 from the bottom of the inlet pipe, S1 from the bottom of
 * the infiltration pipe (the ESP32's S1_MULUT_INLET_CM and S1_PIPA_DATAR_CM).
 */
export const DIM = {
  /** Rack legs under the gutter. */
  rack: { x0: -124, x1: -62 },
  gutter: { x0: -130, x1: -58, bottom: 94, depth: 16 },
  /** S3 standpipe on the gutter: sensor 45 cm above the gutter floor. */
  s3Pipe: { x: -90, diameter: 18, top: 139 },
  /** Upper pipe between the S3 and S2 standpipes. */
  upper: { centerY: 129, diameter: 12 },
  inlet: { bottom: 94, diameter: 12 },
  /** S2 standpipe on the inlet pipe: sensor 44 cm above the pipe's bottom. */
  s2Pipe: { x: -34, diameter: 14, top: 138 },
  /** S1: the vertical infiltration pipe, sensor 132 cm above its bottom. Inlet mouth 91 cm up. */
  infiltration: { x: 0, bottom: 3, height: 132, diameter: 15 },
  /** Horizontal perforated pipe in the box, 11.4 cm inside. */
  perforated: { x1: 66, diameter: 11.4, holes: 8 },
  box: { x0: -14, x1: 74, height: 26 },
  /** Reservoir (tub) with the pump, under the rack. */
  tub: { x0: -116, x1: -70, height: 13 },
} as const;

export interface Levels {
  s1: number | null;
  s2: number | null;
  s3: number | null;
}

/** Lamp colour per sensor, shown on the sensor caps. */
export type Lamps = Record<"s1" | "s2" | "s3", LampColor | null>;

export const clampLevel = (v: number | null, max: number) =>
  v === null || !Number.isFinite(v) ? 0 : Math.min(max, Math.max(0, v));
