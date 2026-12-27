"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function getSnapshot(): boolean {
  return document.visibilityState !== "hidden";
}

function getServerSnapshot(): boolean {
  return true;
}

/** `false` while the browser tab is hidden. Always `true` on the server. */
export function usePageVisible(): boolean {
  // A new function each time, as in useReducedMotion.
  return useSyncExternalStore(subscribe, () => getSnapshot(), getServerSnapshot);
}
