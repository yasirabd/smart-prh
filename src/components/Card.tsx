import type { CSSProperties, ReactNode } from "react";

export function Card({
  children,
  className = "",
  label,
  style,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
  style?: CSSProperties;
}) {
  return (
    <section aria-label={label} style={style} className={`rounded-card bg-card p-6 ${className}`}>
      {children}
    </section>
  );
}
