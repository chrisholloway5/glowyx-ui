"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const list = window.matchMedia(QUERY);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

function getSnapshot(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

/** `true` while the user asks the system for reduced motion. Always `false` on the server. */
export function useReducedMotion(): boolean {
  // A new function each time: React 18 forgets a change that is seen in a render that sets state, and
  // then takes the way back for no change.
  return useSyncExternalStore(subscribe, () => getSnapshot(), getServerSnapshot);
}
