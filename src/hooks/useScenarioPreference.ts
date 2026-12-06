"use client";

import { useCallback, useState } from "react";
import { isScenarioId, type ScenarioId } from "@/lib/scenarios";

const KEY = "smart-prh-scenario";

function initialScenario(): ScenarioId {
  if (typeof window === "undefined") return "auto";
  const param = new URLSearchParams(window.location.search).get("scenario");
  if (isScenarioId(param)) return param;
  try {
    const saved = window.localStorage.getItem(KEY);
    return isScenarioId(saved) ? saved : "auto";
  } catch {
    return "auto";
  }
}

/**
 * The simulation scenario, kept in localStorage like the mode so it carries
 * across pages and reloads. `?scenario=heavy` picks one from the URL.
 */
export function useScenarioPreference() {
  const [scenario, setScenarioState] = useState<ScenarioId>(initialScenario);

  const setScenario = useCallback((next: ScenarioId) => {
    setScenarioState(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Private mode: the choice lasts for this page only.
    }
    const url = new URL(window.location.href);
    if (url.searchParams.has("scenario")) {
      url.searchParams.delete("scenario");
      window.history.replaceState(null, "", url);
    }
  }, []);

  return { scenario, setScenario };
}
