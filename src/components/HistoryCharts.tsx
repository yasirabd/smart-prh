"use client";

import { memo, useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { useLocale } from "@/hooks/useLocale";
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
  // Last hour, or the session so far (at least 10 minutes wide) if it is younger.
  const sessionStart = since !== null ? Math.min(since, now - 10 * MINUTE) : -Infinity;
  const start = Math.max(now - HISTORY_WINDOW_MS, sessionStart);
  const label = start === sessionStart ? t.history.thisSession : t.history.lastHour;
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
    // One card, three charts on a shared time axis: only the last one shows the times.
    <Card label={`${t.history.title}, ${label}`} className={`flex flex-col !px-4 !py-3.5 ${className}`}>
      <h3 className="px-2 text-title-3 font-semibold">
        {t.history.title} <span className="font-normal text-muted">· {label}</span>
      </h3>
      <div className={`mt-1 flex flex-col divide-y divide-line ${fill ? "min-h-0 flex-1" : ""}`}>
        {SENSORS.map((s, i) => (
          <SensorChart
            key={s.key}
            sensor={s}
            points={points}
            start={start}
            now={now}
            ticks={ticks}
            height={fill ? null : chartHeight}
            latest={rows[rows.length - 1]?.[s.key]}
            showTimes={i === SENSORS.length - 1}
          />
        ))}
      </div>
    </Card>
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
  showTimes,
}: {
  sensor: SensorInfo;
  points: { t: number; s1_cm: number | null; s2_cm: number | null; s3_cm: number | null }[];
  start: number;
  now: number;
  ticks: number[];
  /** Fixed plot height, or null to share the parent's height. */
  height: number | null;
  latest: number | null | undefined;
  showTimes: boolean;
}) {
  const { t } = useLocale();
  const name = t.sensor[sensor.key];
  return (
    <section aria-label={t.history.of(name)} className={`flex flex-col pt-2 ${height === null ? "min-h-0 flex-1" : ""}`}>
      <div className="flex items-baseline justify-between gap-3 px-2">
        <h4 className="min-w-0 truncate text-subhead">
          <span className="font-semibold">{sensor.id}</span> <span className="text-muted">{name}</span>
        </h4>
        <span className="shrink-0 text-subhead font-semibold whitespace-nowrap">{formatValue(latest)} cm</span>
      </div>
      {/* When sharing height, the plot is absolutely placed so it has a definite size to measure. */}
      <div style={height === null ? undefined : { height }} className={height === null ? "relative min-h-[48px] flex-1" : ""}>
        <div className={height === null ? "absolute inset-0" : "h-full"}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 6, right: 12, bottom: showTimes ? 0 : 7, left: 0 }}>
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
              // Charts above the last one share its time axis: no labels, no reserved height.
              tick={showTimes ? TICK : false}
              tickLine={false}
              axisLine={false}
              height={showTimes ? 22 : 1}
            />
            <YAxis
              type="number"
              domain={[0, sensor.max]}
              // Short shared-height plots have room for the ends only; the colour bands show the zones.
              ticks={height === null ? [0, sensor.max] : [0, LAMPS[sensor.key].yellowAt, LAMPS[sensor.key].otherAt, sensor.max]}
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
              strokeWidth={2}
              // No fill: the colour zones behind the line are the only tint.
              fill="none"
              // Live data is one point per minute: mark each one. Demo data is denser.
              dot={points.length <= 120 ? { r: 2.5, fill: "var(--accent)", strokeWidth: 0 } : false}
              isAnimationActive={false}
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
