"use client";

import { useMemo } from "react";
import { STALE_AFTER_MS } from "@/lib/config";
import { rowTime } from "@/lib/format";
import { rainSummary } from "@/lib/rain";
import { useDemoFlag } from "./useDemoFlag";
import { useNow } from "./useNow";
import { useReadings } from "./useReadings";
import { useWakeLock } from "./useWakeLock";

/** Everything both pages need: data, clock, staleness and rainfall. */
export function useDashboard() {
  const demo = useDemoFlag();
  const data = useReadings(demo);
  const now = useNow(1000);
  useWakeLock();
  const lastTime = data.latest ? rowTime(data.latest) : null;
  const stale = lastTime !== null && now - lastTime > STALE_AFTER_MS;
  const rain = useMemo(() => rainSummary(data.rows), [data.rows]);
  // Charts redraw their time axis every 5 s rather than every second.
  const chartNow = Math.floor(now / 5000) * 5000;
  return { ...data, now, chartNow, lastTime, stale, rain };
}
