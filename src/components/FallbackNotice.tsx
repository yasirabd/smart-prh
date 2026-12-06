import { InfoBand } from "./InfoBand";

export function FallbackNotice({ reason, recoverable }: { reason: string | null; recoverable: boolean }) {
  if (!reason) return null;
  return (
    <InfoBand
      title="Live data unavailable, showing simulation."
      detail={recoverable ? `${reason} The screen switches back to live data by itself.` : reason}
    />
  );
}

/** Body text while waiting for the first live data. */
export function waitingText(error: string | null, fallbackIn: number | null): string {
  const parts: string[] = [];
  if (error) parts.push(`Cannot reach Supabase: ${error}.`);
  if (fallbackIn !== null) {
    if (!error) parts.push("The device sends a reading every minute.");
    parts.push(`Showing simulation in ${fallbackIn} s if no live data arrives.`);
  }
  return parts.join(" ");
}
