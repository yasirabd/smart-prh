"use client";

import type { SVGProps } from "react";
import { useLocale } from "@/hooks/useLocale";
import { useTween } from "@/hooks/useTween";
import { formatValue, isNum } from "@/lib/format";
import { COLOR_VAR } from "@/lib/lamps";
import { SENSOR_MAX } from "@/lib/config";
import { clampLevel, DIM, type Lamps, type Levels } from "./dimensions";

type Box = { x: number; y0: number; w: number; h: number };

const SPRING = "var(--spring-duration) var(--spring)";
/** Opaque pipe body: a light tint of the wall colour, so joints do not darken. */
const BODY = "color-mix(in srgb, var(--muted) 13%, var(--card))";

/**
 * Side view of the physical model with the live water levels, laid out as in
 * the photo: gutter with its S3 standpipe, S2 standpipe on the inlet pipe, S1
 * infiltration pipe with the perforated pipe in the box, and the pump loop
 * under the rack. Levels animate on a critically damped spring.
 */
export function Model2D({ levels, lamps }: { levels: Levels; lamps?: Lamps }) {
  const { t } = useLocale();
  const { rack, gutter: g, s3Pipe, upper: u, inlet, s2Pipe, infiltration: v, perforated: p, box, tub } = DIM;
  const gTop = g.bottom + g.depth;
  const iTop = inlet.bottom + inlet.diameter;
  const vLeft = v.x - v.diameter / 2;
  const vTop = v.bottom + v.height;

  // Vessels as rectangles (x, bottom y, width, height). Joints overlap by 2 so
  // the body fill hides the walls where two vessels meet.
  const vessels = {
    gutter: { x: g.x0, y0: g.bottom, w: g.x1 - g.x0, h: g.depth },
    s3: { x: s3Pipe.x - s3Pipe.diameter / 2, y0: gTop - 2, w: s3Pipe.diameter, h: s3Pipe.top - gTop + 2 },
    upper: { x: s3Pipe.x, y0: u.centerY - u.diameter / 2, w: s2Pipe.x - s3Pipe.x, h: u.diameter },
    inlet: { x: g.x1 - 2, y0: inlet.bottom, w: vLeft - g.x1 + 4, h: inlet.diameter },
    s2: { x: s2Pipe.x - s2Pipe.diameter / 2, y0: iTop - 2, w: s2Pipe.diameter, h: s2Pipe.top - iTop + 2 },
    s1: { x: vLeft, y0: v.bottom, w: v.diameter, h: v.height },
    perforated: { x: v.x, y0: v.bottom, w: p.x1 - v.x, h: p.diameter },
  } satisfies Record<string, Box>;
  const list = Object.values(vessels);

  // Never above the expected range of each sensor, nor above the part it sits in.
  const s3 = clampLevel(levels.s3, Math.min(SENSOR_MAX.s3_cm, s3Pipe.top - g.bottom));
  const s2 = clampLevel(levels.s2, Math.min(SENSOR_MAX.s2_cm, s2Pipe.top - inlet.bottom));
  const s1 = clampLevel(levels.s1, Math.min(SENSOR_MAX.s1_cm, v.height));
  // Readouts count along while the water moves.
  const shown = { s1: useTween(levels.s1), s2: useTween(levels.s2), s3: useTween(levels.s3) };
  const flowing = s2 >= 0.5 && s1 < inlet.bottom - v.bottom;

  const top = Math.max(s3Pipe.top, s2Pipe.top, vTop);
  const vb = `-176 ${-(top + 38)} 318 ${top + 44}`;
  const name = { fill: "var(--muted)", fontSize: 7.5, fontWeight: 500 } as const;
  const rect = (key: string, b: Box, props: SVGProps<SVGRectElement>) => (
    <rect key={key} x={b.x} y={-(b.y0 + b.h)} width={b.w} height={b.h} {...props} />
  );
  /** Water in `b` up to `fill` cm above its bottom. */
  const water = (key: string, b: Box, fill: number) =>
    rect(key, b, {
      fill: "var(--water)",
      style: {
        transform: `scaleY(${Math.min(1, Math.max(0, fill / b.h))})`,
        transformBox: "fill-box",
        transformOrigin: "bottom",
        transition: `transform ${SPRING}`,
      },
    });
  /** Sensor readout above a standpipe: tag, then the value. */
  const readout = (id: string, x: number, y: number, value: number | null, anchor: "middle" | "start" = "middle") => (
    <text x={x} textAnchor={anchor} fontWeight={600}>
      <tspan x={x} y={-(y + 26)} fontSize={7.5} fill="var(--muted)">
        {id}
      </tspan>
      <tspan x={x} y={-(y + 15)} fontSize={10} fill="var(--fg)" style={{ fontVariantNumeric: "tabular-nums" }}>
        {isNum(value) ? `${formatValue(value)} cm` : "—"}
      </tspan>
    </text>
  );
  // Water areas above the 2 cm joint overlaps.
  const s3Upper = { ...vessels.s3, y0: gTop, h: s3Pipe.top - gTop };
  const s2Upper = { ...vessels.s2, y0: iTop, h: s2Pipe.top - iTop };
  const holeX0 = v.x + v.diameter / 2 + 5;
  const holes = Array.from({ length: p.holes }, (_, i) => holeX0 + ((p.x1 - 5 - holeX0) * i) / (p.holes - 1));
  const hoseX = g.x0 - 10;
  const returnY = 9;

  return (
    <svg
      viewBox={vb}
      className="h-full w-full"
      role="img"
      aria-label={t.model.aria}
    >
      <defs>
        <marker id="flow-arrow" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto">
          <path d="M1 1 5 3 1 5" fill="none" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>

      {/* Floor. */}
      <line x1={-166} x2={132} y1={0} y2={0} stroke="var(--line)" strokeWidth={1.2} />

      {/* Rack under the gutter: two legs and a shelf. */}
      <g stroke="var(--line)" strokeWidth={2.2} strokeLinecap="round">
        <line x1={rack.x0} x2={rack.x0} y1={0} y2={-g.bottom} />
        <line x1={rack.x1} x2={rack.x1} y1={0} y2={-g.bottom} />
        <line x1={rack.x0} x2={rack.x1} y1={-g.bottom * 0.52} y2={-g.bottom * 0.52} />
      </g>

      {/* Pump loop: reservoir, hose up to the gutter, return from the box. */}
      <path
        d={`M${tub.x0 + 10} ${-tub.height * 0.5} H${hoseX} V${-(g.bottom + g.depth / 2)} H${g.x0}`}
        fill="none"
        stroke="var(--muted)"
        strokeOpacity={0.55}
        strokeWidth={2.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d={`M${hoseX} ${-(g.bottom * 0.4)} V${-(g.bottom * 0.62)}`} fill="none" stroke="var(--accent)" strokeWidth={0.01} markerEnd="url(#flow-arrow)" />
      <path
        d={`M${box.x0} ${-returnY} H${tub.x1 - 5} V${-(tub.height - 4)}`}
        fill="none"
        stroke="var(--muted)"
        strokeOpacity={0.55}
        strokeWidth={2.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d={`M${rack.x1 + 26} ${-returnY} H${rack.x1 + 14}`} fill="none" stroke="var(--accent)" strokeWidth={0.01} markerEnd="url(#flow-arrow)" />
      <path
        d={`M${tub.x0} ${-tub.height} L${tub.x0 + 4} 0 H${tub.x1 - 4} L${tub.x1} ${-tub.height}`}
        fill="var(--water)"
        fillOpacity={0.28}
        stroke="var(--muted)"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <rect x={tub.x0 + 6} y={-7.5} width={11} height={6} rx={2} fill="var(--muted)" />

      {/* Infiltration box around the perforated pipe. */}
      <rect x={box.x0} y={-box.height} width={box.x1 - box.x0} height={box.height} fill="var(--track)" />

      {/* Walls, then bodies on top: joints read as one piece of plumbing. */}
      {list.map((b, i) => rect(`w${i}`, b, { fill: "none", stroke: "var(--muted)", strokeWidth: 3, strokeLinejoin: "round" }))}
      {list.map((b, i) => rect(`b${i}`, b, { fill: BODY }))}

      {/* Stream falling from the inlet mouth while water is coming in. */}
      <line
        x1={vLeft + 2.8}
        x2={vLeft + 2.8}
        y1={-inlet.bottom}
        y2={-v.bottom}
        stroke="var(--water)"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeDasharray="5 4"
        style={{
          opacity: flowing ? 0.8 : 0,
          transition: "opacity 300ms ease",
          animation: flowing ? "flow 450ms linear infinite" : undefined,
        }}
      />

      {water("gutter", vessels.gutter, s3)}
      {water("s3", s3Upper, s3 - g.depth)}
      {water("upper", vessels.upper, g.bottom + s3 - vessels.upper.y0)}
      {water("inlet", vessels.inlet, s2)}
      {water("s2", s2Upper, s2 - inlet.diameter)}
      {water("s1", vessels.s1, s1)}
      {water("perforated", vessels.perforated, s1)}

      {/* Holes in the perforated pipe. */}
      {holes.map((x) => (
        <circle key={x} cx={x} cy={-(v.bottom + p.diameter / 2)} r={1.2} fill="var(--card)" stroke="var(--muted)" strokeWidth={0.7} />
      ))}

      {/* Box walls (open top). */}
      <path d={`M${box.x0} ${-box.height} V0 H${box.x1} V${-box.height}`} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeLinejoin="round" />

      {/* Sensors on top of the three standpipes, each with its lamp colour. */}
      {(
        [
          [s3Pipe.x, s3Pipe.top, s3Pipe.diameter, lamps?.s3],
          [s2Pipe.x, s2Pipe.top, s2Pipe.diameter, lamps?.s2],
          [v.x, vTop, v.diameter, lamps?.s1],
        ] as const
      ).map(([x, y, d, c]) => (
        <g key={x}>
          <rect x={x - d / 2 - 1.5} y={-(y + 4.5)} width={d + 3} height={4.5} rx={1.6} fill="var(--fg)" />
          {c && (
            <circle cx={x} cy={-(y + 4.5 + 3.2)} r={2.6} fill={COLOR_VAR[c]} stroke="var(--card)" strokeWidth={0.8} style={{ transition: "fill 300ms ease" }} />
          )}
        </g>
      ))}

      {readout("S3", s3Pipe.x, top, shown.s3)}
      {readout("S2", s2Pipe.x, top, shown.s2)}
      {readout("S1", vLeft - 1.5, top, shown.s1, "start")}

      {/* Part names, next to the parts. */}
      <text x={(g.x0 + s3Pipe.x - s3Pipe.diameter / 2) / 2} y={-(gTop + 5)} textAnchor="middle" {...name}>{t.sensor.s3_cm}</text>
      <text x={(g.x1 + vLeft) / 2} y={-(inlet.bottom - 10)} textAnchor="middle" {...name}>{t.sensor.s2_cm}</text>
      <text x={v.x + v.diameter / 2 + 6} y={-(v.bottom + v.height * 0.5)} {...name}>{t.sensor.s1_cm}</text>
      <text x={(v.x + v.diameter / 2 + box.x1) / 2} y={-(box.height + 5)} textAnchor="middle" {...name}>{t.model.perforated}</text>
      <text x={(tub.x0 + tub.x1) / 2} y={-(tub.height + 5)} textAnchor="middle" {...name}>{t.model.pump}</text>
    </svg>
  );
}
