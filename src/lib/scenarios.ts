import type { LampColor } from "./types";

/**
 * Scenarios for simulation mode, one per situation the physical model can
 * show. Each gives targets the generator (demo.ts) eases toward, so switching
 * scenario moves the levels smoothly instead of jumping.
 */
export type ScenarioId =
  | "auto"
  | "dry"
  | "drizzle"
  | "normal"
  | "heavy"
  | "gutter-blocked"
  | "infiltration-blocked";

export interface Targets {
  /** Rain intensity in mm/h, for the rain gauge. */
  rain: number;
  /** Water level in the gutter (S3), cm. */
  s3: number;
  /** Share of the gutter level that reaches the inlet pipe (S2). */
  pass: number;
  /** Infiltration: "good" soaks away fast, "poor" barely at all. */
  soak: "good" | "poor";
}

export interface Scenario {
  id: ScenarioId;
  label: string;
  /** Button group: the looping story, weather, or a fault to demonstrate. */
  group: "story" | "weather" | "fault";
  /** Lamps once the scenario has settled, S3 · S2 · S1. None for Auto demo. */
  expect: [LampColor, LampColor, LampColor] | null;
  /** One line for visitors: what is happening and what it means. */
  text: string;
  targets: Targets;
}

const T = {
  dry: { rain: 0, s3: 0, pass: 0.33, soak: "good" },
  drizzle: { rain: 10, s3: 8, pass: 0.3, soak: "good" },
  normal: { rain: 40, s3: 14.5, pass: 0.36, soak: "good" },
  heavy: { rain: 90, s3: 19, pass: 0.42, soak: "good" },
  gutterBlocked: { rain: 40, s3: 16, pass: 0.05, soak: "good" },
  infiltrationBlocked: { rain: 40, s3: 14.5, pass: 0.36, soak: "poor" },
} satisfies Record<string, Targets>;

export const SCENARIOS: Scenario[] = [
  {
    id: "auto",
    label: "Auto demo",
    group: "story",
    expect: null,
    text: "A 20-minute story that repeats: dry, normal rain, heavy rain, blocked gutter, recovery.",
    targets: T.dry,
  },
  { id: "dry", label: "No rain", group: "weather", expect: ["merah", "merah", "hijau"], text: "No water comes in. The infiltration pipe is empty and ready.", targets: T.dry },
  { id: "drizzle", label: "Drizzle", group: "weather", expect: ["kuning", "kuning", "hijau"], text: "Little water comes in, and it soaks away at once.", targets: T.drizzle },
  {
    id: "normal",
    label: "Normal rain",
    group: "weather",
    expect: ["hijau", "hijau", "hijau"],
    text: "Rain water flows in and soaks into the ground. The system works well.",
    targets: T.normal,
  },
  {
    id: "heavy",
    label: "Heavy rain",
    group: "weather",
    expect: ["hijau", "hijau", "merah"],
    text: "Water comes in faster than it soaks away, so the infiltration pipe fills up.",
    targets: T.heavy,
  },
  {
    id: "gutter-blocked",
    label: "Gutter blocked",
    group: "fault",
    expect: ["hijau", "merah", "hijau"],
    text: "Water is in the gutter but does not flow in, so the gutter filter needs cleaning.",
    targets: T.gutterBlocked,
  },
  {
    id: "infiltration-blocked",
    label: "Infiltration blocked",
    group: "fault",
    expect: ["hijau", "hijau", "merah"],
    text: "Water cannot soak away, so the infiltration pipe stays full and needs maintenance.",
    targets: T.infiltrationBlocked,
  },
];

const BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s])) as Record<ScenarioId, Scenario>;

export const isScenarioId = (v: unknown): v is ScenarioId => typeof v === "string" && v in BY_ID;

export const scenarioById = (id: ScenarioId): Scenario => BY_ID[id];

/** Auto demo phases, in minutes. */
const AUTO_PHASES: { minutes: number; label: string; text: string; targets: Targets }[] = [
  { minutes: 3, label: "No rain", text: BY_ID.dry.text, targets: T.dry },
  { minutes: 5, label: "Normal rain", text: BY_ID.normal.text, targets: T.normal },
  { minutes: 5, label: "Heavy rain", text: BY_ID.heavy.text, targets: T.heavy },
  { minutes: 4, label: "Gutter blocked", text: BY_ID["gutter-blocked"].text, targets: T.gutterBlocked },
  { minutes: 3, label: "Recovery", text: "The gutter is clear again and water soaks away as before.", targets: T.normal },
];
const AUTO_MS = AUTO_PHASES.reduce((sum, p) => sum + p.minutes, 0) * 60_000;

/** Targets of a scenario at time `t`, and the phase name in Auto demo. */
export function scenarioAt(
  id: ScenarioId,
  t: number,
): { targets: Targets; phase: string | null; text: string } {
  if (id !== "auto") return { targets: BY_ID[id].targets, phase: null, text: BY_ID[id].text };
  let ms = ((t % AUTO_MS) + AUTO_MS) % AUTO_MS;
  for (const p of AUTO_PHASES) {
    const len = p.minutes * 60_000;
    if (ms < len) return { targets: p.targets, phase: p.label, text: p.text };
    ms -= len;
  }
  return { targets: AUTO_PHASES[0].targets, phase: AUTO_PHASES[0].label, text: AUTO_PHASES[0].text };
}
