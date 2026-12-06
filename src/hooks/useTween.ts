"use client";

import { useEffect, useRef, useState } from "react";

/** How long a reading takes to settle on screen; the model's water uses the same. */
export const TWEEN_MS = 600;

/**
 * A number that glides to `target` instead of jumping. Each change starts from
 * the value on screen, so a new reading mid-glide just bends the motion. Jumps
 * when there is no value on either side, when the change is larger than
 * `maxJump`, and with reduced motion.
 */
export function useTween(target: number | null | undefined, ms = TWEEN_MS, maxJump = Infinity): number | null {
  const to = target ?? null;
  const [shown, setShown] = useState(to);
  const at = useRef(to);

  useEffect(() => {
    const from = at.current;
    if (from === to) return;
    const jump =
      to === null ||
      from === null ||
      Math.abs(to - from) > maxJump ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let raf = requestAnimationFrame(function step(t) {
      const p = jump ? 1 : Math.min(1, Math.max(0, (t - t0) / ms));
      // Ease-out: fast at first, then settling.
      const v = p === 1 || to === null || from === null ? to : from + (to - from) * (1 - (1 - p) ** 3);
      at.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [to, ms, maxJump]);

  return shown;
}
