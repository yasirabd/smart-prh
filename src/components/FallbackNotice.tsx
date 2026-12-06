"use client";

import { useLocale } from "@/hooks/useLocale";
import type { Messages } from "@/lib/i18n";
import { InfoBand } from "./InfoBand";

export function FallbackNotice({ reason, recoverable }: { reason: string | null; recoverable: boolean }) {
  const { t } = useLocale();
  if (!reason) return null;
  return <InfoBand title={t.fallback.title} detail={recoverable ? `${reason} ${t.fallback.recovers}` : reason} />;
}

/** Body text while waiting for the first live data. */
export function waitingText(t: Messages, error: string | null, fallbackIn: number | null, noSession = false): string {
  const parts: string[] = [];
  if (error) parts.push(t.waiting.unreachable(error));
  if (fallbackIn !== null) {
    if (!error) parts.push(noSession ? t.waiting.startSession : t.waiting.everyMinute);
    parts.push(t.waiting.simulationIn(fallbackIn));
  }
  return parts.join(" ");
}
