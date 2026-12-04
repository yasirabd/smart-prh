import { formatValue } from "@/lib/format";
import type { RainSummary } from "@/lib/rain";
import { Card } from "./Card";

export function RainCard({ rain }: { rain: RainSummary }) {
  return (
    <Card label="Rainfall" className="flex flex-col">
      <h3 className="text-[20px] leading-tight font-semibold">Rainfall</h3>
      <div className="mt-3 grid gap-3">
        <Figure label="Total" value={formatValue(rain.total)} unit="mm" show={rain.total !== null} />
        <Figure label="Intensity" value={formatValue(rain.intensity, 0)} unit="mm/h" show={rain.intensity !== null} />
      </div>
    </Card>
  );
}

function Figure({ label, value, unit, show }: { label: string; value: string; unit: string; show: boolean }) {
  return (
    <div>
      <p className="text-[15px] text-muted">{label}</p>
      <p className="flex items-baseline gap-1.5">
        <span className="text-[40px] leading-none font-semibold tracking-tight">{value}</span>
        {show && <span className="text-[20px] text-muted">{unit}</span>}
      </p>
    </div>
  );
}
