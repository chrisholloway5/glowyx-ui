"use client";

import { useSyncExternalStore } from "react";

export type Mode = "light" | "dark";

/**
 * Where a live template keeps its mode: the key of ThemeProvider for whoever gives it none. One that stands
 * at this site's address reads what this page sets, and a template in a frame follows at once. One at an address
 * of its own is told (live-talk.ts). The site keeps its own mode elsewhere (site/theme-toggle.tsx).
 */
const KEY = "theme";

const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

export function templateMode(): Mode {
  let kept: string | null = null;
  try {
    kept = localStorage.getItem(KEY);
  } catch {}
  if (kept === "light" || kept === "dark") return kept;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(listener: () => void): () => void {
  // Comes from the frame too, when somebody presses the template's own switch.
  if (listeners.size === 0) addEventListener("storage", tell);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) removeEventListener("storage", tell);
  };
}

/** Puts every live template into a mode. With storage blocked they stay in that of the device. */
export function setTemplateMode(mode: Mode): void {
  try {
    if (localStorage.getItem(KEY) !== mode) localStorage.setItem(KEY, mode);
  } catch {}
  tell();
}

/** The mode of the live templates. `undefined` on a server and while the page wakes up. */
export const useTemplateMode = (): Mode | undefined =>
  useSyncExternalStore<Mode | undefined>(subscribe, templateMode, () => undefined);
