import type { SensorInfo } from "@/lib/config";
import { formatValue, isNum } from "@/lib/format";
import { COLOR_NAME, COLOR_VAR, LAMPS, zones } from "@/lib/lamps";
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
}: {
  sensor: SensorInfo;
  value: number | null | undefined;
  color: LampColor | null;
  stale: boolean;
}) {
  const lamp = LAMPS[sensor.key];
  const fill = color ? COLOR_VAR[color] : "var(--lamp-off)";
  const has = isNum(value);
  const pos = has ? Math.min(1, Math.max(0, value / sensor.max)) : 0;

  return (
    <Card label={`${sensor.id} ${sensor.name}, ${lamp.title}`} className="flex flex-col">
      <h2 className="text-title-3">
        <span className="font-semibold">{sensor.id}</span> <span className="text-muted">{sensor.name}</span>
      </h2>

      <div className="mt-4 flex items-center gap-5">
        <div
          aria-hidden
          className="size-[112px] shrink-0 rounded-full transition-[background-color,box-shadow,opacity] duration-(--spring-duration) ease-spring"
          style={{
            backgroundColor: fill,
            opacity: stale ? 0.4 : 1,
            boxShadow:
              color && !stale
                ? `0 0 40px 2px color-mix(in srgb, ${fill} 38%, transparent), inset 0 2px 6px rgb(255 255 255 / .35), inset 0 -10px 20px rgb(0 0 0 / .14)`
                : "inset 0 2px 6px rgb(255 255 255 / .2), inset 0 -10px 20px rgb(0 0 0 / .12)",
          }}
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-callout font-semibold text-muted">{lamp.title}</p>
            {stale && (
              <span className="rounded-full bg-warning-fill px-2.5 py-0.5 text-footnote font-semibold text-warning">
                Last known
              </span>
            )}
          </div>
          <p className="text-display-3 font-semibold">{color ? COLOR_NAME[color] : "No data"}</p>
          {color && <p className="mt-1.5 text-body">{lamp.text[color]}</p>}
        </div>
      </div>

      <p className="mt-6 flex items-baseline gap-1.5">
        <span className="text-display font-semibold">{formatValue(value)}</span>
        {has && <span className="text-title-2 text-muted">cm</span>}
      </p>

      {/* Scale with the lamp's colour zones and a marker at the current level. */}
      <div
        className="relative mt-4 h-2.5"
        role="meter"
        aria-label={`${sensor.name} level`}
        aria-valuemin={0}
        aria-valuemax={sensor.max}
        aria-valuenow={has ? value : undefined}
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
            className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-card bg-fg shadow-[0_1px_4px_rgb(0_0_0/0.25)] transition-[left] duration-(--spring-duration) ease-spring"
            style={{ left: `${pos * 100}%` }}
          />
        )}
      </div>
      <div className="mt-2 flex justify-between text-subhead text-muted">
        <span>0</span>
        <span>{sensor.max} cm</span>
      </div>
    </Card>
  );
}
