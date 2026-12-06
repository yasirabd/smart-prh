"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useLocale } from "@/hooks/useLocale";
import type { Source } from "@/hooks/useDashboard";
import type { Mode } from "@/hooks/useModePreference";
import { formatClock, rowTime } from "@/lib/format";
import type { Reading } from "@/lib/types";
import { LanguageToggle } from "./LanguageToggle";
import { ModeToggle } from "./ModeToggle";

export function Header({
  subtitle,
  latest,
  now,
  onModeChange,
  source,
  scenario,
  session,
  link,
}: {
  subtitle: string;
  latest: Reading | null;
  now: number;
  onModeChange: (m: Mode) => void;
  source: Source;
  /** Scenario menu, shown while the simulation is on screen. */
  scenario?: ReactNode;
  /** Session Start/Stop control, shown while the Live screen is up. */
  session?: ReactNode;
  link: { href: string; label: string };
}) {
  const { t } = useLocale();
  const time = latest ? rowTime(latest) : null;
  return (
    <header // On a phone the header wraps to several rows, so it scrolls away with the page.
    className="material-bar scroll-edge top-0 z-20 -mx-5 -mt-5 flex min-h-[68px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-7 py-3 min-[700px]:sticky short:-mx-4 short:-mt-4 short:min-h-14 short:px-6 short:py-1.5">
      <div className="flex items-baseline gap-4">
        <h1 className="text-large-title font-bold">Smart-PRH</h1>
        <p className="hidden text-title-3 text-muted min-[1440px]:block">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
        {source === "simulation" && scenario}
        {/* The age of the data matters for live data only; simulated rows are always fresh. */}
        {source === "live" && (
          <p className="px-1 text-callout whitespace-nowrap text-muted" aria-live="polite">
            {time === null ? (
              t.noDataYet
            ) : (
              <>
                {t.lastData} <span className="font-semibold text-fg tabular-nums">{t.ago(now - time)}</span>
                <span className="sr-only"> {t.at(formatClock(time))}</span>
              </>
            )}
          </p>
        )}
        {source === "live" && session}
        {/* The switch shows what is on screen: with Live chosen but no live data,
            it sits on Simulation (Auto demo) and slides back when data arrives.
            Tapping Live brings up the Live screen, where a session is started. */}
        <ModeToggle mode={source} onChange={onModeChange} />
        <LanguageToggle />
        <Link
          href={link.href}
          className="pressable flex h-11 shrink-0 items-center gap-1 rounded-full pr-2 pl-3 text-callout whitespace-nowrap text-accent hover:underline"
        >
          {link.label}
          <svg width="8" height="14" viewBox="0 0 8 14" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m1.5 1.5 5 5.5-5 5.5" />
          </svg>
        </Link>
      </div>
    </header>
  );
}
