"use client";

import { useState } from "react";
import { useLocale } from "@/hooks/useLocale";
import { useTween } from "@/hooks/useTween";
import type { SensorInfo } from "@/lib/config";
import { formatValue, isNum } from "@/lib/format";
import { COLOR_VAR, zones } from "@/lib/lamps";
import type { LampColor } from "@/lib/types";
import { Card } from "./Card";

/**
 * One sensor with its lamp: the lamp and what its colour means, then the water
 * level on a scale coloured with the lamp's zones.
 */
export function StatusCard({
  sensor,
  value,
  color,
  stale,
  delay = 0,
}: {
  sensor: SensorInfo;
  value: number | null | undefined;
  color: LampColor | null;
  stale: boolean;
  /** Entrance delay in ms, for the stagger on load. */
  delay?: number;
}) {
  const { t } = useLocale();
  // Count colour changes after the first render: each one sends a ring out of the lamp.
  const [seen, setSeen] = useState(color);
  const [changes, setChanges] = useState(0);
  if (seen !== color) {
    setSeen(color);
    setChanges((n) => n + 1);
  }
  const lamp = t.lamp[sensor.key];
  const name = t.sensor[sensor.key];
  const fill = color ? COLOR_VAR[color] : "var(--lamp-off)";
  // The figure and the marker glide to each new reading together.
  const shown = useTween(isNum(value) ? value : null);
  const has = isNum(shown);
  const pos = has ? Math.min(1, Math.max(0, shown / sensor.max)) : 0;

  return (
    <Card label={`${sensor.id} ${name}, ${lamp.title}`} className="rise flex flex-col !p-5 short:!p-3.5" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-title-3 short:text-callout">
          <span className="font-semibold">{sensor.id}</span> <span className="text-muted">{name}</span>
        </h2>
        {stale && (
          <span className="shrink-0 rounded-full bg-warning-fill px-2.5 py-0.5 text-footnote font-semibold text-warning">
            {t.stale.badge}
          </span>
        )}
      </div>

      {/* Lamp, sized to the screen height so the page fits without scrolling.
          A flat disc: the colour is the signal, so no glow around it. */}
      <div className="mt-3 flex items-center gap-5 short:mt-1.5 short:gap-3.5">
        <div aria-hidden className="relative size-[clamp(56px,12.5vh,112px)] shrink-0">
          {changes > 0 && color && !stale && (
            <span key={changes} className="ring absolute inset-0 rounded-full border-[3px]" style={{ borderColor: fill }} />
          )}
          <div
            className="size-full rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] transition-[background-color,opacity] duration-300 ease-out"
            style={{ backgroundColor: fill, opacity: stale ? 0.4 : 1 }}
          />
        </div>
        <div className="min-w-0">
          {/* The meaning leads; the colour name backs it up for colour-blind readers. */}
          <p key={`c-${color}`} className="swap-in text-callout font-semibold text-muted short:text-footnote">{color ? t.color[color] : lamp.title}</p>
          <p key={`m-${color}`} className="swap-in mt-0.5 text-title-1 font-semibold text-balance short:mt-0 short:text-title-3">{color ? lamp[color] : t.noData}</p>
        </div>
      </div>

      {/* Level, then the scale with the lamp's colour zones and a marker. */}
      <div className="mt-4 flex items-end gap-5 short:mt-1.5">
        <p className="flex shrink-0 items-baseline gap-1">
          <span className="text-[clamp(2rem,6.4vh,3.5rem)] leading-none font-semibold tracking-[-0.035em] tabular-nums">{formatValue(shown)}</span>
          {has && <span className="text-title-3 text-muted">cm</span>}
        </p>
        <div className="min-w-0 flex-1 pb-0.5">
          <div
            className="relative h-2.5"
            role="meter"
            aria-label={t.level(name)}
            aria-valuemin={0}
            aria-valuemax={sensor.max}
            aria-valuenow={isNum(value) ? value : undefined}
          >
            <div className="flex h-full gap-0.5 overflow-hidden rounded-full">
              {zones(sensor.key, sensor.max).map((z) => (
                <div
                  key={z.color}
                  className="h-full transition-opacity duration-300"
                  style={{
                    flexGrow: z.to - z.from,
                    backgroundColor: COLOR_VAR[z.color],
                    opacity: z.color === color ? 0.9 : 0.28,
                  }}
                />
              ))}
            </div>
            {has && (
              <div
                aria-hidden
                className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card bg-fg shadow-[0_1px_4px_rgb(0_0_0/0.25)]"
                style={{ left: `${pos * 100}%` }}
              />
            )}
          </div>
          <div className="mt-1.5 flex justify-between text-footnote text-muted">
            <span>0</span>
            <span>{sensor.max} cm</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
