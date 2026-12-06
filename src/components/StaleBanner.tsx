"use client";

import { useLocale } from "@/hooks/useLocale";
import { formatClock } from "@/lib/format";

/** Warning when the device has stopped sending: orange tint, like a system warning. */
export function StaleBanner({ since }: { since: number }) {
  const { t } = useLocale();
  return (
    <div role="alert" className="flex items-center gap-3 rounded-card bg-warning-fill px-6 py-3.5">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden className="shrink-0 text-warning" fill="currentColor">
        <path d="M10.3 3.6a2 2 0 0 1 3.4 0l8.4 14.5a2 2 0 0 1-1.7 3H3.6a2 2 0 0 1-1.7-3L10.3 3.6Z" />
        <path d="M12 9v4.5M12 17v.01" stroke="var(--card)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <p className="text-title-3 font-semibold">
        {t.stale.stoppedAt(formatClock(since))}
        <span className="font-normal text-muted"> · {t.stale.lastKnownValues}</span>
      </p>
    </div>
  );
}
