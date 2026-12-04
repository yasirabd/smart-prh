"use client";

import { useEffect } from "react";

/** Keep the screen awake where the browser supports the Wake Lock API. */
export function useWakeLock() {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let disposed = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (disposed) void lock.release();
      } catch {
        // Not allowed (e.g. battery saver); the tablet setting is the main safeguard.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (lock) void lock.release();
    };
  }, []);
}
