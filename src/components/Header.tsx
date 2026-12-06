"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Source } from "@/hooks/useDashboard";
import type { Mode } from "@/hooks/useModePreference";
import { formatAgo, formatClock, rowTime } from "@/lib/format";
import type { Reading } from "@/lib/types";
import { ModeToggle } from "./ModeToggle";

export function Header({
  subtitle,
  latest,
  now,
  mode,
  onModeChange,
  source,
  session,
  link,
}: {
  subtitle: string;
  latest: Reading | null;
  now: number;
  mode: Mode;
  onModeChange: (m: Mode) => void;
  source: Source;
  /** Session Start/Stop control, shown while Live is selected. */
  session?: ReactNode;
  link: { href: string; label: string };
}) {
  const t = latest ? rowTime(latest) : null;
  return (
    <header className="material-bar scroll-edge sticky top-0 z-20 -mx-5 -mt-5 flex min-h-[68px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-7 py-3">
      <div className="flex items-baseline gap-4">
        <h1 className="text-large-title font-bold">Smart-PRH</h1>
        <p className="hidden text-title-3 text-muted min-[1440px]:block">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
        {source === "simulation" && (
          <span className="shrink-0 rounded-full bg-accent/12 px-3.5 py-1.5 text-callout font-semibold text-accent">
            Simulation
          </span>
        )}
        <p className="px-1 text-callout whitespace-nowrap text-muted" aria-live="polite">
          {t === null ? (
            "No data yet"
          ) : (
            <>
              Last data <span className="font-semibold text-fg">{formatAgo(now - t)}</span>
              <span className="sr-only"> at {formatClock(t)}</span>
            </>
          )}
        </p>
        {mode === "live" && session}
        <ModeToggle mode={mode} onChange={onModeChange} />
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
