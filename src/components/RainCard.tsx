"use client";

import { useLocale } from "@/hooks/useLocale";
import { useTween } from "@/hooks/useTween";
import { formatValue } from "@/lib/format";
import type { RainSummary } from "@/lib/rain";

/**
 * Rainfall in the model card's header, side by side: the total over the
 * history range and the intensity the device sent, each with a note saying
 * what span it covers. A dash when either is unknown.
 */
export function RainFigures({ rain, sinceSim = false }: { rain: RainSummary; sinceSim?: boolean }) {
  const { t } = useLocale();
  const total = useTween(rain.total);
  const intensity = useTween(rain.intensity);
  return (
    <div role="group" aria-label={t.rain.title} className="flex shrink-0 gap-6 text-right">
      <Figure label={t.rain.total} value={formatValue(total)} unit="mm" show={total !== null} note={sinceSim ? t.rain.totalSinceSim : t.rain.totalNote} />
      <Figure label={t.rain.intensity} value={formatValue(intensity)} unit="mm/h" show={intensity !== null} note={t.rain.intensityNote} />
    </div>
  );
}

function Figure({ label, value, unit, show, note }: { label: string; value: string; unit: string; show: boolean; note: string }) {
  return (
    <div>
      <p className="text-subhead text-muted">{label}</p>
      <p className="flex items-baseline justify-end gap-1">
        <span className="text-title-1 font-semibold tabular-nums">{value}</span>
        {show && <span className="text-subhead text-muted">{unit}</span>}
      </p>
      <p className="text-footnote whitespace-nowrap text-muted">{note}</p>
    </div>
  );
}
