import type { LampColor } from "./types";

/**
 * Scenarios for simulation mode, one per situation the physical model can
 * show. Each gives targets the generator (demo.ts) eases toward, so switching
 * scenario moves the levels smoothly instead of jumping. Labels and
 * descriptions are in i18n.ts, keyed by the scenario id.
 */
export type ScenarioId =
  | "auto"
  | "dry"
  | "drizzle"
  | "normal"
  | "heavy"
  | "inlet-blocked"
  | "infiltration-blocked";

/** What Auto demo is playing: a scenario, or its closing "recovery" phase. */
export type PhaseKey = Exclude<ScenarioId, "auto"> | "recovery";

export interface Targets {
  /** Rain intensity in mm/h, for the rain gauge. */
  rain: number;
  /** Water level in the gutter (S3), cm. */
  s3: number;
  /** Share of the gutter level that reaches the inlet pipe (S2). */
  pass: number;
  /** cm the infiltration pipe (S1) rises per step, per cm in the inlet pipe. */
  inflow: number;
  /** Infiltration: "good" soaks away fast, "poor" barely at all. */
  soak: "good" | "poor";
}

export interface Scenario {
  id: ScenarioId;
  /** Menu group: the looping story, weather, or a fault to demonstrate. */
  group: "story" | "weather" | "fault";
  /** Lamps once the scenario has settled, S3 · S2 · S1. None for Auto demo. */
  expect: [LampColor, LampColor, LampColor] | null;
  targets: Targets;
}

const T = {
  dry: { rain: 0, s3: 0, pass: 0.4, inflow: 0.5, soak: "good" },
  drizzle: { rain: 10, s3: 7.5, pass: 0.4, inflow: 0.5, soak: "good" },
  normal: { rain: 40, s3: 12.5, pass: 0.4, inflow: 0.5, soak: "good" },
  // Heavy rain pushes water in faster than it can soak away.
  heavy: { rain: 90, s3: 14.3, pass: 0.4, inflow: 0.72, soak: "good" },
  inletBlocked: { rain: 40, s3: 13.5, pass: 0.05, inflow: 0.5, soak: "good" },
  infiltrationBlocked: { rain: 40, s3: 12.5, pass: 0.4, inflow: 0.5, soak: "poor" },
} satisfies Record<string, Targets>;

export const SCENARIOS: Scenario[] = [
  { id: "auto", group: "story", expect: null, targets: T.dry },
  { id: "dry", group: "weather", expect: ["merah", "merah", "hijau"], targets: T.dry },
  { id: "drizzle", group: "weather", expect: ["kuning", "kuning", "hijau"], targets: T.drizzle },
  { id: "normal", group: "weather", expect: ["hijau", "hijau", "hijau"], targets: T.normal },
  { id: "heavy", group: "weather", expect: ["hijau", "hijau", "merah"], targets: T.heavy },
  { id: "inlet-blocked", group: "fault", expect: ["hijau", "merah", "hijau"], targets: T.inletBlocked },
  {
    id: "infiltration-blocked",
    group: "fault",
    expect: ["hijau", "hijau", "merah"],
    targets: T.infiltrationBlocked,
  },
];

const BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s])) as Record<ScenarioId, Scenario>;

export const isScenarioId = (v: unknown): v is ScenarioId => typeof v === "string" && v in BY_ID;

export const scenarioById = (id: ScenarioId): Scenario => BY_ID[id];

/** Auto demo phases, in minutes. */
const AUTO_PHASES: { minutes: number; key: PhaseKey; targets: Targets }[] = [
  { minutes: 5, key: "normal", targets: T.normal },
  { minutes: 5, key: "heavy", targets: T.heavy },
  { minutes: 4, key: "inlet-blocked", targets: T.inletBlocked },
  { minutes: 3, key: "recovery", targets: T.normal },
  { minutes: 3, key: "dry", targets: T.dry },
];
const AUTO_MS = AUTO_PHASES.reduce((sum, p) => sum + p.minutes, 0) * 60_000;

/** When the Auto demo loop begins: set as the simulation starts, so it opens on normal rain. */
let autoStart = 0;
/** Levels need about a minute to settle, so the loop is taken to have begun this long ago. */
const AUTO_LEAD_MS = 2 * 60_000;

/** Start the Auto demo loop so that at time `t` normal rain is already on screen. */
export function startAuto(t: number) {
  autoStart = t - AUTO_LEAD_MS;
}

/** Targets of a scenario at time `t`, and the phase playing in Auto demo. */
export function scenarioAt(id: ScenarioId, t: number): { targets: Targets; phase: PhaseKey | null } {
  if (id !== "auto") return { targets: BY_ID[id].targets, phase: null };
  let ms = (((t - autoStart) % AUTO_MS) + AUTO_MS) % AUTO_MS;
  for (const p of AUTO_PHASES) {
    const len = p.minutes * 60_000;
    if (ms < len) return { targets: p.targets, phase: p.key };
    ms -= len;
  }
  return { targets: AUTO_PHASES[0].targets, phase: AUTO_PHASES[0].key };
}
