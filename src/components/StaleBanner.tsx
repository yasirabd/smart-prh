import { formatClock } from "@/lib/format";

export function StaleBanner({ since }: { since: number }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-[20px] bg-fg px-6 py-3 text-[22px] font-semibold text-bg"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3 2 20h20L12 3Z" />
        <path d="M12 10v4M12 17.5v.01" />
      </svg>
      Data stopped at {formatClock(since)}
    </div>
  );
}
