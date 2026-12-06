import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  label,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <section aria-label={label} className={`rounded-card bg-card p-6 ${className}`}>
      {children}
    </section>
  );
}
