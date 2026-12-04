"use client";

import Link from "next/link";
import { formatAgo, formatClock, rowTime } from "@/lib/format";
import type { Reading } from "@/lib/types";

export function Header({
  subtitle,
  latest,
  now,
  demo,
  link,
}: {
  subtitle: string;
  latest: Reading | null;
  now: number;
  demo: boolean;
  link: { href: string; label: string };
}) {
  const t = latest ? rowTime(latest) : null;
  const href = demo ? `${link.href}?demo=1` : link.href;
  return (
    <header className="flex items-center justify-between gap-6 px-2">
      <div className="flex items-baseline gap-4">
        <h1 className="text-[32px] font-semibold tracking-tight">Smart-PRH</h1>
        <p className="text-[20px] text-muted">{subtitle}</p>
      </div>
      <div className="flex items-center gap-4">
        {demo && (
          <span className="rounded-full border-2 border-accent px-4 py-1 text-[18px] font-semibold text-accent">
            Demo mode
          </span>
        )}
        <p className="text-[20px] text-muted" aria-live="polite">
          {t === null ? (
            "No data yet"
          ) : (
            <>
              Last data <span className="font-semibold text-fg">{formatAgo(now - t)}</span>
              <span className="sr-only"> at {formatClock(t)}</span>
            </>
          )}
        </p>
        <Link
          href={href}
          className="rounded-full px-3 py-1 text-[16px] text-muted transition-colors duration-200 hover:text-fg"
        >
          {link.label}
        </Link>
      </div>
    </header>
  );
}
