"use client";

import { useCallback, useState } from "react";

export type Mode = "live" | "simulation";

const KEY = "smart-prh-mode";

function initialMode(): Mode {
  if (typeof window === "undefined") return "live";
  const demo = new URLSearchParams(window.location.search).get("demo");
  if (demo === "1" || demo === "true") return "simulation";
  try {
    return window.localStorage.getItem(KEY) === "simulation" ? "simulation" : "live";
  } catch {
    return "live";
  }
}

/**
 * The chosen data source, kept in localStorage so it carries across pages and
 * reloads. `?demo=1` forces simulation. Also returns when Live was last chosen,
 * which starts the fallback countdown, and whether that was a tap on this page
 * (`liveAsked`) rather than the saved choice.
 */
export function useModePreference() {
  const [mode, setModeState] = useState<Mode>(initialMode);
  const [liveSince, setLiveSince] = useState(() => Date.now());
  const [liveAsked, setLiveAsked] = useState(false);

  const setMode = useCallback((next: Mode) => {
    setModeState(next);
    if (next === "live") setLiveSince(Date.now());
    setLiveAsked(next === "live");
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Private mode: the choice lasts for this page only.
    }
    const url = new URL(window.location.href);
    if (url.searchParams.has("demo")) {
      url.searchParams.delete("demo");
      window.history.replaceState(null, "", url);
    }
  }, []);

  return { mode, setMode, liveSince, liveAsked };
}
