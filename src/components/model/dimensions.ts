/**
 * Model geometry in centimetres, side view: x to the right, y up, ground at
 * y = 0. Edit these numbers to match the physical Smart-PRH model; the 3D
 * scene and the 2D fallback both read from here.
 *
 * Water flows gutter -> inlet pipe -> vertical infiltration pipe -> horizontal
 * perforated pipe in the soil.
 */
export const DIM = {
  gutter: { x0: -170, x1: -60, bottom: 14, depth: 25, width: 22 }, // S3, max 25 cm
  inlet: { x0: -60, x1: -9, centerY: 8, diameter: 12 }, // S2, max 12 cm
  infiltration: { x: 0, bottom: -126, height: 140, diameter: 18 }, // S1, max 140 cm
  perforated: { x0: 9, x1: 180, centerY: -120, diameter: 12, holes: 14 },
  soil: { x0: -30, x1: 200, bottom: -140, depth: 50 },
} as const;

export interface Levels {
  s1: number | null;
  s2: number | null;
  s3: number | null;
}

export const clampLevel = (v: number | null, max: number) =>
  v === null || !Number.isFinite(v) ? 0 : Math.min(max, Math.max(0, v));
