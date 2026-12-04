import type { SensorInfo } from "@/lib/config";
import { formatValue, isNum } from "@/lib/format";
import { Card } from "./Card";

export function SensorCard({ sensor, value }: { sensor: SensorInfo; value: number | null | undefined }) {
  const has = isNum(value);
  const frac = has ? Math.min(1, Math.max(0, value / sensor.max)) : 0;
  return (
    <Card label={`${sensor.id} ${sensor.name}`} className="flex flex-col">
      <h3 className="text-[20px] leading-tight">
        <span className="font-semibold">{sensor.id}</span>{" "}
        <span className="text-muted">{sensor.name}</span>
      </h3>
      <p className="mt-3 flex items-baseline gap-1.5">
        <span className="text-[64px] leading-none font-semibold tracking-tight">{formatValue(value)}</span>
        {has && <span className="text-[24px] text-muted">cm</span>}
      </p>
      <div
        className="mt-5 h-3 overflow-hidden rounded-full bg-track"
        role="meter"
        aria-label={`${sensor.name} level`}
        aria-valuemin={0}
        aria-valuemax={sensor.max}
        aria-valuenow={has ? value : undefined}
      >
        <div
          className="h-full origin-left rounded-full bg-accent transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${frac})` }}
        />
      </div>
      <p className="mt-2 text-[15px] text-muted">max {sensor.max} cm</p>
    </Card>
  );
}
