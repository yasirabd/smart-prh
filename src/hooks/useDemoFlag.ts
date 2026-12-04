"use client";

import { useState } from "react";

/** True when the URL has ?demo=1. Only used in client-only components. */
export function useDemoFlag(): boolean {
  const [demo] = useState(() => {
    if (typeof window === "undefined") return false;
    const v = new URLSearchParams(window.location.search).get("demo");
    return v === "1" || v === "true";
  });
  return demo;
}
