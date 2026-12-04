import type { LampColor } from "./types";

export type LampId = "a" | "b";

export const LAMP_TITLE: Record<LampId, string> = {
  a: "Inflow",
  b: "Infiltration",
};

export const LAMP_TEXT: Record<LampId, Record<LampColor, string>> = {
  a: {
    hijau: "Inflow is normal",
    kuning: "Inlet pipe is partly blocked",
    merah: "Inlet pipe is blocked",
  },
  b: {
    hijau: "Water is infiltrating well",
    kuning: "Infiltration is slowing",
    merah: "Infiltration is poor or the pipe is full",
  },
};

export const COLOR_NAME: Record<LampColor, string> = {
  hijau: "Green",
  kuning: "Yellow",
  merah: "Red",
};

export function parseLamp(value: unknown): LampColor | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return v === "hijau" || v === "kuning" || v === "merah" ? v : null;
}
