"use client";

import { memo, useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { HISTORY_WINDOW_MS, SENSORS, type SensorInfo } from "@/lib/config";
import { formatClock, formatValue, rowTime } from "@/lib/format";
import { COLOR_VAR, LAMPS, zones } from "@/lib/lamps";
import type { Reading } from "@/lib/types";
import { Card } from "./Card";

const TICK = { fill: "var(--muted)", fontSize: 13 };
const MINUTE = 60_000;

export const HistoryCharts = memo(function HistoryCharts({
  rows,
  now,
  chartHeight = 96,
  since = null,
}: {
  rows: readonly Reading[];
  now: number;
  chartHeight?: number;
  /** Session start: when less than an hour ago, the axis starts there. */
  since?: number | null;
}) {
  // Last hour, or the session so far (at least 10 minutes wide) if it is younger.
  const sessionStart = since !== null ? Math.min(since, now - 10 * MINUTE) : -Infinity;
  const start = Math.max(now - HISTORY_WINDOW_MS, sessionStart);
  const label = start === sessionStart ? "this session" : "last hour";
  const ticks = useMemo(() => {
    const out: number[] = [];
    const step = now - start > 30 * MINUTE ? 10 * MINUTE : 2 * MINUTE;
    const first = Math.ceil(start / step) * step;
    for (let t = first; t <= now; t += step) out.push(t);
    return out;
  }, [start, now]);
  const points = useMemo(
    () =>
      rows
        .map((r) => ({ t: rowTime(r), s1_cm: r.s1_cm, s2_cm: r.s2_cm, s3_cm: r.s3_cm }))
        .filter((p) => p.t >= start - MINUTE),
    [rows, start],
  );

  return (
    <div className="flex flex-col gap-4">
      {SENSORS.map((s) => (
        <SensorChart key={s.key} sensor={s} points={points} start={start} now={now} ticks={ticks} height={chartHeight} latest={rows[rows.length - 1]?.[s.key]} label={label} />
      ))}
    </div>
  );
});

function SensorChart({
  sensor,
  points,
  start,
  now,
  ticks,
  height,
  latest,
  label,
}: {
  sensor: SensorInfo;
  points: { t: number; s1_cm: number | null; s2_cm: number | null; s3_cm: number | null }[];
  start: number;
  now: number;
  ticks: number[];
  height: number;
  latest: number | null | undefined;
  label: string;
}) {
  return (
    <Card label={`${sensor.name} history`} className="!px-4 !py-3">
      <div className="flex items-baseline justify-between gap-3 px-2">
        <h3 className="min-w-0 truncate text-body">
          <span className="font-semibold">{sensor.id}</span> <span className="text-muted">{sensor.name} · {label}</span>
        </h3>
        <span className="shrink-0 text-body font-semibold whitespace-nowrap">{formatValue(latest)} cm</span>
      </div>
      <div style={{ height }} className="mt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`fill-${sensor.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
              </linearGradient>
            </defs>
            {/* The lamp's colour zones behind the line. */}
            {zones(sensor.key, sensor.max).map((z) => (
              <ReferenceArea key={z.color} y1={z.from} y2={z.to} fill={COLOR_VAR[z.color]} fillOpacity={0.1} strokeOpacity={0} ifOverflow="hidden" />
            ))}
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="t"
              type="number"
              domain={[start, now]}
              ticks={ticks}
              allowDataOverflow
              tickFormatter={(t: number) => formatClock(t, false)}
              tick={TICK}
              tickLine={false}
              axisLine={false}
              height={22}
            />
            <YAxis
              type="number"
              domain={[0, sensor.max]}
              ticks={[0, LAMPS[sensor.key].yellowAt, LAMPS[sensor.key].otherAt, sensor.max]}
              interval={0}
              allowDataOverflow
              tick={TICK}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <Area
              dataKey={sensor.key}
              type="monotone"
              stroke="var(--accent)"
              strokeWidth={2.5}
              fill={`url(#fill-${sensor.key})`}
              // Live data is one point per minute: mark each one. Demo data is denser.
              dot={points.length <= 120 ? { r: 2.5, fill: "var(--accent)", strokeWidth: 0 } : false}
              isAnimationActive={false}
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
