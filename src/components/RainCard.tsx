"use client";

import { useLocale } from "@/hooks/useLocale";
import { formatValue } from "@/lib/format";
import type { RainSummary } from "@/lib/rain";

/**
 * Rainfall in the model card's header: total (since the session start when
 * there is one) and intensity, side by side.
 */
export function RainFigures({ rain, sinceSession = false }: { rain: RainSummary; sinceSession?: boolean }) {
  const { t } = useLocale();
  return (
    <div role="group" aria-label={t.rain.total} className="flex shrink-0 gap-6 text-right">
      <Figure label={sinceSession ? t.rain.sinceStart : t.rain.total} value={formatValue(rain.total)} unit="mm" show={rain.total !== null} />
      <Figure label={t.rain.intensity} value={formatValue(rain.intensity, 0)} unit="mm/h" show={rain.intensity !== null} />
    </div>
  );
}

function Figure({ label, value, unit, show }: { label: string; value: string; unit: string; show: boolean }) {
  return (
    <div>
      <p className="text-subhead text-muted">{label}</p>
      <p className="flex items-baseline justify-end gap-1">
        <span className="text-title-1 font-semibold">{value}</span>
        {show && <span className="text-subhead text-muted">{unit}</span>}
      </p>
    </div>
  );
}
