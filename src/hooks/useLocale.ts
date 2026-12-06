"use client";

import { useSyncExternalStore } from "react";
import { MESSAGES, type Locale, type Messages } from "@/lib/i18n";

const KEY = "smart-prh-lang";
const DEFAULT: Locale = "id";
const isLocale = (v: unknown): v is Locale => v === "en" || v === "id";

function initial(): Locale {
  if (typeof window === "undefined") return DEFAULT;
  const param = new URLSearchParams(window.location.search).get("lang");
  if (isLocale(param)) return param;
  try {
    const saved = window.localStorage.getItem(KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Private mode: use the default.
  }
  return DEFAULT;
}

// One language for the whole page, shared by every component without a provider.
let current: Locale | null = null;
const listeners = new Set<() => void>();

function get(): Locale {
  if (current === null) {
    current = initial();
    if (typeof document !== "undefined") document.documentElement.lang = current;
  }
  return current;
}

export function setLocale(next: Locale) {
  current = next;
  document.documentElement.lang = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url);
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The page language and its messages. The choice is kept in localStorage;
 * `?lang=id` or `?lang=en` picks one from the URL; otherwise the page is in
 * Indonesian.
 */
export function useLocale(): { locale: Locale; t: Messages; setLocale: (l: Locale) => void } {
  const locale = useSyncExternalStore(subscribe, get, () => DEFAULT);
  return { locale, t: MESSAGES[locale], setLocale };
}
