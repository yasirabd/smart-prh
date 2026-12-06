import { COLOR_NAME, LAMP_TEXT, LAMP_TITLE, parseLamp, type LampId } from "@/lib/lamps";
import type { LampColor } from "@/lib/types";
import { Card } from "./Card";

const FILL: Record<LampColor, string> = {
  hijau: "var(--lamp-green)",
  kuning: "var(--lamp-yellow)",
  merah: "var(--lamp-red)",
};

export function Lamp({ id, value, stale }: { id: LampId; value: string | null | undefined; stale: boolean }) {
  const color = parseLamp(value);
  const fill = color ? FILL[color] : "var(--lamp-off)";
  return (
    <Card label={`Lamp ${id.toUpperCase()}, ${LAMP_TITLE[id]}`} className="flex items-center gap-8">
      <div
        aria-hidden
        className="size-[168px] shrink-0 rounded-full transition-[background-color,box-shadow,opacity] duration-(--spring-duration) ease-spring"
        style={{
          backgroundColor: fill,
          opacity: stale ? 0.4 : 1,
          boxShadow:
            color && !stale
              ? `0 0 48px 4px color-mix(in srgb, ${fill} 38%, transparent), inset 0 2px 6px rgb(255 255 255 / .35), inset 0 -12px 24px rgb(0 0 0 / .14)`
              : "inset 0 2px 6px rgb(255 255 255 / .2), inset 0 -12px 24px rgb(0 0 0 / .12)",
        }}
      />
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <h2 className="text-title-2 font-semibold text-muted">{LAMP_TITLE[id]}</h2>
          {stale && (
            <span className="rounded-full bg-warning-fill px-3 py-1 text-subhead font-semibold text-warning">
              Last known
            </span>
          )}
        </div>
        <p className="mt-1 text-display-2 font-semibold">
          {color ? COLOR_NAME[color] : "No data yet"}
        </p>
        {color && <p className="mt-3 text-title-3">{LAMP_TEXT[id][color]}</p>}
      </div>
    </Card>
  );
}
