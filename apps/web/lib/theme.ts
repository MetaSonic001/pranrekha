"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

/**
 * Area-based theming: ops screens (control, planning, analytics) default to dark for long shifts;
 * field screens (hospital, crew) default to light for daylight legibility; public pages are always light.
 * The user's choice is remembered per area.
 */
export type Area = "ops" | "field" | "public";
type Theme = "light" | "dark";

function apply(t: Theme) {
  document.documentElement.classList.toggle("dark", t === "dark");
  document.documentElement.style.colorScheme = t;
}

function subscribe(cb: () => void) {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => o.disconnect();
}

export function useHtmlTheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "light",
  );
}

export function useAreaTheme(area: Area): { theme: Theme; toggle: () => void } {
  const theme = useHtmlTheme();
  useEffect(() => {
    if (area === "public") return apply("light");
    const saved = window.localStorage.getItem(`pr.theme.${area}`) as Theme | null;
    apply(saved ?? (area === "ops" ? "dark" : "light"));
  }, [area]);
  const toggle = useCallback(() => {
    const next: Theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    if (area !== "public") window.localStorage.setItem(`pr.theme.${area}`, next);
    apply(next);
  }, [area]);
  return { theme, toggle };
}
