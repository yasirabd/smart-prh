"use client";

import { memo, useMemo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { HISTORY_WINDOW_MS, SENSORS, type SensorInfo } from "@/lib/config";
import { formatClock, formatValue, rowTime } from "@/lib/format";
import type { Reading } from "@/lib/types";
import { Card } from "./Card";

const TICK = { fill: "var(--muted)", fontSize: 13 };
const MINUTE = 60_000;

export const HistoryCharts = memo(function HistoryCharts({
  rows,
  now,
  chartHeight = 96,
}: {
  rows: readonly Reading[];
  now: number;
  chartHeight?: number;
}) {
  const start = now - HISTORY_WINDOW_MS;
  const ticks = useMemo(() => {
    const out: number[] = [];
    const step = 10 * MINUTE;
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
        <SensorChart key={s.key} sensor={s} points={points} start={start} now={now} ticks={ticks} height={chartHeight} latest={rows[rows.length - 1]?.[s.key]} />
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
}: {
  sensor: SensorInfo;
  points: { t: number; s1_cm: number | null; s2_cm: number | null; s3_cm: number | null }[];
  start: number;
  now: number;
  ticks: number[];
  height: number;
  latest: number | null | undefined;
}) {
  return (
    <Card label={`${sensor.name} history`} className="!px-4 !py-3">
      <div className="flex items-baseline justify-between px-2">
        <h3 className="text-[17px]">
          <span className="font-semibold">{sensor.id}</span> <span className="text-muted">{sensor.name} · last hour</span>
        </h3>
        <span className="text-[17px] font-semibold">{formatValue(latest)} cm</span>
      </div>
      <div style={{ height }} className="mt-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="0" />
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
              ticks={[0, sensor.max / 2, sensor.max]}
              allowDataOverflow
              tick={TICK}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <Line
              dataKey={sensor.key}
              type="monotone"
              stroke="var(--accent)"
              strokeWidth={2.5}
              // Live data is one point per minute: mark each one. Demo data is denser.
              dot={points.length <= 120 ? { r: 2.5, fill: "var(--accent)", strokeWidth: 0 } : false}
              isAnimationActive={false}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
