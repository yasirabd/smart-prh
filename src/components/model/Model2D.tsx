import { SENSOR_MAX } from "@/lib/config";
import { formatValue, isNum } from "@/lib/format";
import { clampLevel, DIM, type Levels } from "./dimensions";

/** Side view of the model with the live water levels (animated on a critically damped spring). */
export function Model2D({ levels }: { levels: Levels }) {
  const { gutter: g, inlet: p, infiltration: v, perforated: h, soil } = DIM;
  const s3 = clampLevel(levels.s3, SENSOR_MAX.s3_cm) / g.depth;
  const s2 = clampLevel(levels.s2, SENSOR_MAX.s2_cm) / p.diameter;
  const s1raw = clampLevel(levels.s1, SENSOR_MAX.s1_cm);
  const s1 = s1raw / v.height;
  const perf = Math.min(1, s1raw / h.diameter);

  const vx0 = v.x - v.diameter / 2;
  const top = g.bottom + g.depth;
  const pad = 20;
  const vb = `${g.x0 - pad} ${-(top + pad)} ${h.x1 - g.x0 + pad * 2} ${top - soil.bottom + pad * 2}`;
  const water = (x: number, yTop: number, w: number, hgt: number, frac: number) => (
    <rect
      x={x}
      y={-yTop}
      width={w}
      height={hgt}
      fill="var(--water)"
      style={{
        transform: `scaleY(${frac})`,
        transformBox: "fill-box",
        transformOrigin: "bottom",
        transition: "transform var(--spring-duration) var(--spring)",
      }}
    />
  );
  const pipe = { fill: "none", stroke: "var(--muted)", strokeWidth: 1.6 } as const;
  const label = { fill: "var(--muted)", fontSize: 9, fontWeight: 600 } as const;
  const cm = (v: number | null) => (isNum(v) ? `${formatValue(v)} cm` : "—");
  const val = (v: number | null) => (
    <tspan fill="var(--fg)" dx={3}>
      {cm(v)}
    </tspan>
  );

  return (
    <svg viewBox={vb} className="h-full w-full" role="img" aria-label="Side view of the gutter, inlet pipe, infiltration pipe and perforated pipe with current water levels">
      <rect x={soil.x0} y={0} width={soil.x1 - soil.x0} height={-soil.bottom} fill="var(--track)" />
      <line x1={g.x0 - pad} x2={h.x1 + pad} y1={0} y2={0} stroke="var(--line)" strokeWidth={1.2} />

      {water(g.x0, g.bottom + g.depth, g.x1 - g.x0, g.depth, s3)}
      <path d={`M${g.x0} ${-top} V${-g.bottom} H${g.x1} V${-top}`} {...pipe} />

      {water(p.x0, p.centerY + p.diameter / 2, p.x1 - p.x0, p.diameter, s2)}
      <rect x={p.x0} y={-(p.centerY + p.diameter / 2)} width={p.x1 - p.x0} height={p.diameter} {...pipe} />

      {water(vx0, v.bottom + v.height, v.diameter, v.height, s1)}
      <rect x={vx0} y={-(v.bottom + v.height)} width={v.diameter} height={v.height} {...pipe} />

      {water(h.x0, h.centerY + h.diameter / 2, h.x1 - h.x0, h.diameter, perf)}
      <rect x={h.x0} y={-(h.centerY + h.diameter / 2)} width={h.x1 - h.x0} height={h.diameter} {...pipe} strokeDasharray="5 3" />

      <text x={(g.x0 + g.x1) / 2} y={-(top + 6)} textAnchor="middle" {...label}>S3 Gutter{val(levels.s3)}</text>
      <text x={p.x1 - 4} y={-(p.centerY - p.diameter / 2) + 11} textAnchor="end" {...label}>S2 Inlet{val(levels.s2)}</text>
      <text x={v.x + v.diameter / 2 + 5} y={-(v.bottom + v.height * 0.55)} {...label}>S1 Infiltration pipe{val(levels.s1)}</text>
      <text x={(h.x0 + h.x1) / 2 + 20} y={-(h.centerY + h.diameter / 2 + 5)} textAnchor="middle" {...label}>Perforated pipe</text>
    </svg>
  );
}
