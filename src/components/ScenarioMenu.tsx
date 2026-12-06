"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "@/hooks/useLocale";
import { COLOR_VAR } from "@/lib/lamps";
import type { ScenarioInfo } from "@/hooks/useDashboard";
import { SCENARIOS, type Scenario, type ScenarioId } from "@/lib/scenarios";

const GROUPS: Scenario["group"][] = ["story", "weather", "fault"];

/**
 * Scenario pop-up button for Simulation mode, in the header. Seven choices
 * are too many for a segmented control, so they sit in a menu grouped as
 * Demo, Weather and Faults, each with the lamps it ends on. The menu grows
 * out of its button and closes on a choice, a tap outside or Escape.
 */
export function ScenarioMenu({
  scenario,
  info,
  onChange,
}: {
  scenario: ScenarioId;
  info: ScenarioInfo;
  onChange: (s: ScenarioId) => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    // Focus the chosen item so arrow-free keyboard use starts in the menu.
    root.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="pressable flex h-11 items-center gap-2 rounded-full bg-accent/12 pr-3.5 pl-4 text-callout font-semibold whitespace-nowrap text-accent"
      >
        <span className="sr-only">{t.scenarioMenu.label}: </span>
        {t.scenario[info.id].label}
        {info.phase && <span className="font-normal"> · {t.scenario[info.phase].label}</span>}
        <svg
          width="12"
          height="8"
          viewBox="0 0 12 8"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-transform duration-200 ease-(--ease-out)"
          style={{ transform: open ? "rotate(180deg)" : undefined }}
        >
          <path d="m1.5 1.5 4.5 4.5 4.5-4.5" />
        </svg>
      </button>

      {/* Always in the page so it can fade out as well as in; closed means display: none. */}
      {
        <div
          id={menuId}
          role="menu"
          aria-label={t.scenarioMenu.label}
          // Opaque: the header is already a blurred layer, and a blur nested in one does
          // not blur the page behind it, so a translucent menu is unreadable on some tablets.
          // Never taller than the screen below the header, less room for a system bar
          // drawn over the page; on a short screen the list scrolls inside the menu.
          className={`absolute top-full right-0 z-30 mt-2 max-h-[calc(100dvh-9.5rem)] w-[340px] origin-top-right overflow-y-auto overscroll-contain rounded-card border border-line bg-card p-2 shadow-[0_12px_40px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.08)] transition-[opacity,scale,display] transition-discrete ease-(--ease-out) starting:scale-95 starting:opacity-0 ${
            open ? "block duration-200" : "hidden scale-95 opacity-0 duration-150"
          }`}
        >
          {GROUPS.map((g, gi) => (
            <div key={g} role="group" aria-label={t.scenarioMenu.groups[g]} className={gi > 0 ? "mt-1 border-t border-line pt-1" : ""}>
              <p className="px-3 pt-1.5 pb-0.5 text-footnote font-semibold text-muted">{t.scenarioMenu.groups[g]}</p>
              {SCENARIOS.filter((s) => s.group === g).map((s) => {
                const checked = s.id === scenario;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={checked}
                    onClick={() => {
                      onChange(s.id);
                      setOpen(false);
                    }}
                    className="pressable flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-callout hover:bg-track focus-visible:bg-track"
                  >
                    <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden className={checked ? "text-accent" : "invisible"} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m1.5 6.5 3.5 3.5 7.5-8.5" />
                    </svg>
                    <span className={`flex-1 ${checked ? "font-semibold" : ""}`}>{t.scenario[s.id].label}</span>
                    {s.expect && (
                      <span className="flex gap-1">
                        {s.expect.map((c, i) => (
                          <span key={i} aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: COLOR_VAR[c] }} />
                        ))}
                        <span className="sr-only">
                          {t.scenarioMenu.endsOn(t.color[s.expect[0]], t.color[s.expect[1]], t.color[s.expect[2]])}
                        </span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
          <p className="mt-1 border-t border-line px-3 pt-2.5 pb-1.5 text-footnote text-muted">
            {t.scenarioMenu.dots}
          </p>
        </div>
      }
    </div>
  );
}
