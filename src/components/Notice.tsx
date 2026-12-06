import type { ReactNode } from "react";
import { Card } from "./Card";

/** Full-width empty state. `busy` adds an activity indicator above the title. */
export function Notice({ title, busy = false, children }: { title: string; busy?: boolean; children?: ReactNode }) {
  return (
    <Card className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      {busy && <Spinner />}
      <p className="text-display-2 font-semibold">{title}</p>
      {children && <div className="mt-4 max-w-[720px] text-title-3 text-muted">{children}</div>}
    </Card>
  );
}

/** Activity indicator: eight fading spokes, like the system one. Static with reduced motion. */
function Spinner() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      aria-hidden
      className="mb-6 text-muted"
      style={{ animation: "spin 1s steps(8) infinite" }}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x="16.5"
          y="3"
          width="3"
          height="9"
          rx="1.5"
          fill="currentColor"
          opacity={0.25 + (0.75 * i) / 7}
          transform={`rotate(${i * 45} 18 18)`}
        />
      ))}
    </svg>
  );
}
