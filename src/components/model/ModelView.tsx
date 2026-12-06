import type { ReactNode } from "react";
import { Card } from "../Card";
import type { Lamps, Levels } from "./dimensions";
import { Model2D } from "./Model2D";

/**
 * The side view of the model, filling its card. The header holds the title,
 * an optional caption (the simulation scenario) and, on the right, `aside`
 * (rainfall).
 */
export function ModelView({
  levels,
  lamps,
  title,
  caption,
  aside,
  className = "",
}: {
  levels: Levels;
  lamps?: Lamps;
  title: string;
  caption?: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <Card label={title} className={`flex flex-col short:!p-4 ${className}`}>
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h3 className="text-title-3 font-semibold">{title}</h3>
          {caption && <p className="mt-0.5 text-subhead text-muted short:line-clamp-2">{caption}</p>}
        </div>
        {aside}
      </div>
      <div className="relative mt-2 min-h-0 flex-1">
        <div className="absolute inset-0">
          <Model2D levels={levels} lamps={lamps} />
        </div>
      </div>
    </Card>
  );
}
