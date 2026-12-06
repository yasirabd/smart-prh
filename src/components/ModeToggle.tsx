"use client";

import { useLocale } from "@/hooks/useLocale";
import type { Mode } from "@/hooks/useModePreference";

const OPTIONS: Mode[] = ["live", "simulation"];

/**
 * Segmented control between live Supabase data and generated data.
 * Equal-width segments; the thumb slides to the chosen one on a spring.
 */
export function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const { t } = useLocale();
  const index = Math.max(0, OPTIONS.indexOf(mode));
  return (
    <div role="group" aria-label={t.mode.label} className="relative grid h-11 shrink-0 grid-cols-2 rounded-full bg-track p-0.5">
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0.5 rounded-full bg-thumb shadow-[0_3px_8px_rgb(0_0_0/0.12),0_3px_1px_rgb(0_0_0/0.04)] transition-transform duration-(--spring-duration) ease-spring"
        style={{ width: "calc(50% - 2px)", transform: `translateX(${index * 100}%)` }}
      />
      {OPTIONS.map((o) => {
        const active = o === mode;
        return (
          <button
            key={o}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o)}
            className={`pressable relative rounded-full px-4 text-callout font-semibold whitespace-nowrap ${
              active ? "text-fg" : "text-muted hover:text-fg"
            }`}
          >
            {t.mode[o]}
          </button>
        );
      })}
    </div>
  );
}
