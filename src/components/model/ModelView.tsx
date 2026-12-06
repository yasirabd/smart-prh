import { Card } from "../Card";
import type { Levels } from "./dimensions";
import { Model2D } from "./Model2D";

export function ModelView({ levels, className = "" }: { levels: Levels; className?: string }) {
  return (
    <Card label="Model" className={`flex flex-col ${className}`}>
      <h3 className="text-title-3 font-semibold">Live model</h3>
      <div className="relative mt-2 min-h-0 flex-1">
        <div className="absolute inset-0">
          <Model2D levels={levels} />
        </div>
      </div>
    </Card>
  );
}
