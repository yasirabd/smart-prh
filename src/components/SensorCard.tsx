import type { SensorInfo } from "@/lib/config";
import { formatValue, isNum } from "@/lib/format";
import { Card } from "./Card";

export function SensorCard({ sensor, value }: { sensor: SensorInfo; value: number | null | undefined }) {
  const has = isNum(value);
  const frac = has ? Math.min(1, Math.max(0, value / sensor.max)) : 0;
  return (
    <Card label={`${sensor.id} ${sensor.name}`} className="flex flex-col">
      <h3 className="text-title-3">
        <span className="font-semibold">{sensor.id}</span>{" "}
        <span className="text-muted">{sensor.name}</span>
      </h3>
      <p className="mt-3 mb-5 flex items-baseline gap-1.5">
        <span className="text-display font-semibold">{formatValue(value)}</span>
        {has && <span className="text-title-2 text-muted">cm</span>}
      </p>
      <div
        className="mt-auto h-2 overflow-hidden rounded-full bg-track"
        role="meter"
        aria-label={`${sensor.name} level`}
        aria-valuemin={0}
        aria-valuemax={sensor.max}
        aria-valuenow={has ? value : undefined}
      >
        <div
          className="h-full origin-left rounded-full bg-accent transition-transform duration-(--spring-duration) ease-spring"
          style={{ transform: `scaleX(${frac})` }}
        />
      </div>
      <p className="mt-2 text-subhead text-muted">Max {sensor.max} cm</p>
    </Card>
  );
}
