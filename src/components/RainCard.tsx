import { formatValue } from "@/lib/format";
import type { RainSummary } from "@/lib/rain";
import { Card } from "./Card";

/** Rainfall: total (since the session start when there is one) and intensity, side by side. */
export function RainCard({ rain, sinceSession = false }: { rain: RainSummary; sinceSession?: boolean }) {
  return (
    <Card label="Rainfall" className="!py-5">
      <h3 className="text-title-3 font-semibold">Rainfall</h3>
      <div className="mt-2 grid grid-cols-2 gap-4">
        <Figure label={sinceSession ? "Since session start" : "Total"} value={formatValue(rain.total)} unit="mm" show={rain.total !== null} />
        <Figure label="Intensity" value={formatValue(rain.intensity, 0)} unit="mm/h" show={rain.intensity !== null} />
      </div>
    </Card>
  );
}

function Figure({ label, value, unit, show }: { label: string; value: string; unit: string; show: boolean }) {
  return (
    <div>
      <p className="text-subhead text-muted">{label}</p>
      <p className="mt-0.5 flex items-baseline gap-1.5">
        <span className="text-display-3 font-semibold">{value}</span>
        {show && <span className="text-title-3 text-muted">{unit}</span>}
      </p>
    </div>
  );
}
