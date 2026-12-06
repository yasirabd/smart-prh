"use client";

import { useLocale } from "@/hooks/useLocale";
import { LOCALES } from "@/lib/i18n";

/** Indonesian | English, a small segmented control like the Live | Simulation switch. */
export function LanguageToggle() {
  const { locale, t, setLocale } = useLocale();
  const index = Math.max(0, LOCALES.findIndex((l) => l.value === locale));
  return (
    <div role="group" aria-label={t.language} className="relative grid h-11 shrink-0 grid-cols-2 rounded-full bg-track p-0.5">
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0.5 rounded-full bg-thumb shadow-[0_3px_8px_rgb(0_0_0/0.12),0_3px_1px_rgb(0_0_0/0.04)] transition-transform duration-(--spring-duration) ease-spring"
        style={{ width: "calc(50% - 2px)", transform: `translateX(${index * 100}%)` }}
      />
      {LOCALES.map((l) => {
        const active = l.value === locale;
        return (
          <button
            key={l.value}
            type="button"
            lang={l.value}
            aria-label={l.name}
            aria-pressed={active}
            onClick={() => setLocale(l.value)}
            className={`pressable relative min-w-11 rounded-full px-3 text-callout font-semibold ${
              active ? "text-fg" : "text-muted hover:text-fg"
            }`}
          >
            {l.short}
          </button>
        );
      })}
    </div>
  );
}
