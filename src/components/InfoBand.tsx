/** Neutral notice shown while the screen falls back to simulation. */
export function InfoBand({ title, detail }: { title: string; detail: string }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-card bg-card px-6 py-3.5">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className="mt-0.5 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 11v6M12 7.5v.01" />
      </svg>
      <p className="text-body">
        <span className="font-semibold">{title}</span> <span className="text-muted">{detail}</span>
      </p>
    </div>
  );
}
