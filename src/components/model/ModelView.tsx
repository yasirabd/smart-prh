import { Card } from "../Card";
import type { Lamps, Levels } from "./dimensions";
import { Model2D } from "./Model2D";

export function ModelView({ levels, lamps, className = "" }: { levels: Levels; lamps?: Lamps; className?: string }) {
  return (
    <Card label="Model" className={`flex flex-col ${className}`}>
      <h3 className="text-title-3 font-semibold">Live model</h3>
      <div className="relative mt-2 min-h-0 flex-1">
        <div className="absolute inset-0">
          <Model2D levels={levels} lamps={lamps} />
        </div>
      </div>
    </Card>
  );
}
