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
        className="size-[168px] shrink-0 rounded-full transition-[background-color,box-shadow,opacity] duration-300 ease-out"
        style={{
          backgroundColor: fill,
          opacity: stale ? 0.4 : 1,
          boxShadow:
            color && !stale
              ? `0 0 56px 6px color-mix(in srgb, ${fill} 45%, transparent), inset 0 -10px 24px rgba(0,0,0,.12)`
              : "inset 0 -10px 24px rgba(0,0,0,.12)",
        }}
      />
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <h2 className="text-[24px] font-semibold text-muted">{LAMP_TITLE[id]}</h2>
          {stale && (
            <span className="rounded-full bg-track px-3 py-0.5 text-[16px] font-semibold text-fg">
              Last known
            </span>
          )}
        </div>
        <p className="mt-1 text-[48px] leading-[1.1] font-semibold">
          {color ? COLOR_NAME[color] : "No data yet"}
        </p>
        {color && <p className="mt-2 text-[22px] leading-snug">{LAMP_TEXT[id][color]}</p>}
      </div>
    </Card>
  );
}
