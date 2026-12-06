"use client";

import { useEffect, useState } from "react";
import type { LiveState } from "@/hooks/useReadings";
import { formatClock } from "@/lib/format";

const CONFIRM_MS = 4000;

function duration(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60_000));
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

/** Start / Stop of an exhibition session. Stop needs a second tap within 4 s. */
export function SessionControl({ live, now }: { live: LiveState; now: number }) {
  const [confirmUntil, setConfirmUntil] = useState(0);
  const confirming = confirmUntil > now;

  useEffect(() => {
    if (!confirmUntil) return;
    const t = setTimeout(() => setConfirmUntil(0), Math.max(0, confirmUntil - Date.now()));
    return () => clearTimeout(t);
  }, [confirmUntil]);

  if (!live.configured || live.sessionState === "unknown" || live.sessionState === "unsupported") return null;

  if (live.sessionState === "none" || !live.session) {
    return (
      <button
        type="button"
        disabled={live.busy}
        onClick={() => void live.startSession()}
        className="pressable flex h-11 shrink-0 items-center gap-2 rounded-full bg-accent px-5 text-callout font-semibold whitespace-nowrap text-white disabled:opacity-50"
      >
        <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden fill="currentColor">
          <path d="M1 1.7v10.6a1 1 0 0 0 1.5.86l9-5.3a1 1 0 0 0 0-1.72l-9-5.3A1 1 0 0 0 1 1.7Z" />
        </svg>
        {live.busy ? "Starting…" : "Start session"}
      </button>
    );
  }

  const started = Date.parse(live.session.started_at);
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 rounded-full bg-track py-0.5 pr-0.5 pl-4">
      <span className="flex items-center gap-2 text-callout whitespace-nowrap">
        <span aria-hidden className="size-2 rounded-full bg-lamp-green" />
        <span className="font-semibold">Session</span>
        <span className="text-muted">
          {formatClock(started, false)} · {duration(now - started)}
        </span>
      </span>
      <button
        type="button"
        disabled={live.busy}
        onClick={() => {
          if (confirming) {
            setConfirmUntil(0);
            void live.stopSession();
          } else {
            setConfirmUntil(Date.now() + CONFIRM_MS);
          }
        }}
        className={`pressable h-10 rounded-full px-4 text-callout font-semibold whitespace-nowrap disabled:opacity-50 ${
          confirming ? "bg-danger text-white" : "bg-thumb text-danger shadow-[0_1px_3px_rgb(0_0_0/0.1)]"
        }`}
      >
        {live.busy ? "Stopping…" : confirming ? "Tap again to stop" : "Stop"}
      </button>
    </div>
  );
}
