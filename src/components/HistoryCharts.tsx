"use client";

import { memo, useMemo } from "react";
import { useLocale } from "@/hooks/useLocale";
import { useTween } from "@/hooks/useTween";
import { HISTORY_WINDOW_MS, SENSORS, type SensorInfo } from "@/lib/config";
import { formatClock, formatValue, isNum, rowTime } from "@/lib/format";
import { COLOR_VAR, LAMPS, zones } from "@/lib/lamps";
import type { Reading, SensorKey } from "@/lib/types";
import { Card } from "./Card";

const MINUTE = 60_000;
/** A larger step in time is a different data set (mode or session change): no glide. */
const MAX_GLIDE_MS = 3 * MINUTE;

type Point = { t: number } & Record<SensorKey, number | null>;

export const HistoryCharts = memo(function HistoryCharts({
  rows,
  now,
  chartHeight = 96,
  fill = false,
  since = null,
  className = "",
}: {
  rows: readonly Reading[];
  now: number;
  chartHeight?: number;
  /** Share the parent's height between the three charts instead of a fixed height. */
  fill?: boolean;
  className?: string;
  /** Session start: when less than an hour ago, the axis starts there. */
  since?: number | null;
}) {
  const { t } = useLocale();
  const all = useMemo<Point[]>(
    () => rows.map((r) => ({ t: rowTime(r), s1_cm: r.s1_cm, s2_cm: r.s2_cm, s3_cm: r.s3_cm })),
    [rows],
  );
  // The time axis and the end of the line glide to each new reading, so the
  // line draws itself forward instead of jumping.
  const end = useTween(now, undefined, MAX_GLIDE_MS) ?? now;
  const lastT = all.length ? all[all.length - 1].t : null;
  const head = useTween(lastT, undefined, MAX_GLIDE_MS) ?? lastT;

  // Last hour, or the session so far (at least 10 minutes wide) if it is younger.
  const sessionStart = since !== null ? Math.min(since, end - 10 * MINUTE) : -Infinity;
  const start = Math.max(end - HISTORY_WINDOW_MS, sessionStart);
  const label = start === sessionStart ? t.history.thisSession : t.history.lastHour;
  const step = end - start > 30 * MINUTE ? 10 * MINUTE : 2 * MINUTE;
  const ticks: number[] = [];
  for (let tick = Math.ceil(start / step) * step; tick <= end; tick += step) ticks.push(tick);

  const points = useMemo(() => all.filter((p) => p.t >= start - MINUTE), [all, start]);

  return (
    // One card, three charts of equal height on a shared time axis.
    <Card label={`${t.history.title}, ${label}`} className={`flex flex-col !px-4 !py-3.5 short:!py-2.5 ${className}`}>
      {/* On a short screen the room goes to the plots; each chart still has its own name. */}
      <h3 className="px-2 text-title-3 font-semibold short:hidden">
        {t.history.title} <span className="font-normal text-muted">· {label}</span>
      </h3>
      <div className={`mt-1 flex flex-col divide-y divide-line short:mt-0 ${fill ? "min-h-0 flex-1" : ""}`}>
        {SENSORS.map((s) => (
          <SensorChart
            key={s.key}
            sensor={s}
            points={points}
            head={head}
            start={start}
            end={end}
            height={fill ? null : chartHeight}
          />
        ))}
      </div>
      {/* One time axis under the three charts, lined up with their plots. */}
      <div aria-hidden className="relative mr-3 ml-9 h-5 text-[13px] leading-none text-muted">
        {ticks.map((tick) => {
          const at = (tick - start) / (end - start);
          // A label at the left edge would run into the scale's numbers.
          if (at < 0.04) return null;
          return (
            <span key={tick} className="absolute top-1 -translate-x-1/2 tabular-nums" style={{ left: `${at * 100}%` }}>
              {formatClock(tick, false)}
            </span>
          );
        })}
      </div>
    </Card>
  );
});

/** Line, point marks and the point at the head, as SVG paths in a 100 x 100 box. */
function trace(points: Point[], key: SensorKey, head: number | null, start: number, end: number, max: number) {
  const x = (t: number) => (((t - start) / (end - start)) * 100).toFixed(2);
  const y = (v: number) => ((1 - Math.min(max, Math.max(0, v)) / max) * 100).toFixed(2);
  let line = "";
  let marks = "";
  let tip: { x: string; y: string; value: number } | null = null;
  let pen = false;
  let prev: Point | null = null;
  for (const p of points) {
    const v = p[key];
    if (head !== null && p.t > head) {
      // Part of the way from the previous point to this one.
      const from = prev?.[key];
      if (prev && isNum(from) && isNum(v)) {
        const value = from + ((v - from) * (head - prev.t)) / (p.t - prev.t);
        line += `L${x(head)} ${y(value)}`;
        tip = { x: x(head), y: y(value), value };
      }
      break;
    }
    if (isNum(v)) {
      line += `${pen ? "L" : "M"}${x(p.t)} ${y(v)}`;
      marks += `M${x(p.t)} ${y(v)}h0`;
      tip = { x: x(p.t), y: y(v), value: v };
      pen = true;
    } else {
      // A gap in the data breaks the line.
      pen = false;
      tip = null;
    }
    prev = p;
  }
  return { line, marks, tip };
}

function SensorChart({
  sensor,
  points,
  head,
  start,
  end,
  height,
}: {
  sensor: SensorInfo;
  points: Point[];
  /** Time the line is drawn up to. */
  head: number | null;
  start: number;
  end: number;
  /** Fixed plot height, or null to share the parent's height. */
  height: number | null;
}) {
  const { t } = useLocale();
  const name = t.sensor[sensor.key];
  const max = sensor.max;
  const { line, marks, tip } = trace(points, sensor.key, head, start, end, max);
  // Short shared-height plots have room for the ends only; the colour bands show the zones.
  const yTicks = height === null ? [0, max] : [0, LAMPS[sensor.key].yellowAt, LAMPS[sensor.key].otherAt, max];
  const top = (v: number) => `${(1 - v / max) * 100}%`;

  return (
    <section aria-label={t.history.of(name)} className={`flex flex-col pt-2 short:pt-1.5 ${height === null ? "flex-1" : ""}`}>
      <div className="flex items-baseline justify-between gap-3 px-2">
        <h4 className="min-w-0 truncate text-subhead">
          <span className="font-semibold">{sensor.id}</span> <span className="text-muted">{name}</span>
        </h4>
        <span className="shrink-0 text-subhead font-semibold whitespace-nowrap tabular-nums">{formatValue(tip?.value)} cm</span>
      </div>
      {/* When sharing height, the plot is absolutely placed so it has a definite size. */}
      <div style={height === null ? undefined : { height }} className={height === null ? "relative min-h-[48px] flex-1 short:min-h-[34px]" : "relative"}>
        <div
          aria-hidden
          className="absolute top-2 right-3 bottom-[7px] left-9 text-[13px] leading-none text-muted"
        >
          {yTicks.map((v) => (
            <span key={v} className="absolute right-full -translate-y-1/2 pr-2" style={{ top: top(v) }}>
              {v}
            </span>
          ))}
          {/* Clipped left and right only, so the line at the top of the scale keeps its full width. */}
          <div className="absolute inset-y-0 -right-1.5 left-0 overflow-x-clip">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-y-0 left-0 h-full w-[calc(100%-6px)] overflow-visible"
            >
              {/* The lamp's colour zones behind the line. */}
              {zones(sensor.key, max).map((z) => (
                <rect key={z.color} x={0} width={100} y={(1 - z.to / max) * 100} height={((z.to - z.from) / max) * 100} fill={COLOR_VAR[z.color]} fillOpacity={0.1} />
              ))}
              {yTicks.map((v) => (
                <line key={v} x1={0} x2={100} y1={(1 - v / max) * 100} y2={(1 - v / max) * 100} stroke="var(--line)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
              ))}
              <g fill="none" stroke="var(--accent)" strokeLinecap="round" strokeLinejoin="round">
                <path d={line} strokeWidth={2} vectorEffect="non-scaling-stroke" />
                {/* Live data is one point per minute: mark each one. Demo data is denser. */}
                {points.length <= 120 && <path d={marks} strokeWidth={5} vectorEffect="non-scaling-stroke" />}
                {tip && <path d={`M${tip.x} ${tip.y}h0`} strokeWidth={7} vectorEffect="non-scaling-stroke" />}
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
