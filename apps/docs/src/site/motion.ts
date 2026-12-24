"use client";

import { useReducedMotion } from "glowyx-ui";
import { useSyncExternalStore } from "react";
import { MOTION_KEY } from "./motion-key";

/**
 * Pausing motion is one setting for the whole site, kept until the visitor plays it again. On <html>
 * it is `data-motion`: "off" from the head script, when nothing has started, and "paused" from a
 * button, when what moves stays where it is. Whoever asks looks only whether it is there.
 */
function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-motion"],
  });
  return () => observer.disconnect();
}

const isPaused = () => document.documentElement.dataset.motion !== undefined;

/** Whether the visitor has paused motion on this site. */
export const useMotionPaused = (): boolean =>
  useSyncExternalStore(subscribe, isPaused, () => false);

/** Whether everything has to stand still: paused here, or less motion asked for in the system. */
export function useStill(): boolean {
  const reduced = useReducedMotion();
  return useMotionPaused() || reduced;
}

export function setMotionPaused(paused: boolean): void {
  const root = document.documentElement;
  if (paused) root.dataset.motion = "paused";
  else delete root.dataset.motion;
  try {
    localStorage.setItem(MOTION_KEY, paused ? "off" : "on");
  } catch {
    // Storage is blocked: it holds until the next page load.
  }
}
