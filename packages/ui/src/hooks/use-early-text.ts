"use client";

import { type RefObject, useRef } from "react";
import { useHydrated } from "./use-hydrated.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

/**
 * Runs `take` once, with a field that people have typed into before React woke the page that a server
 * sent. React doesn't know of that text, and would put back the one at the start with the next thing
 * that changes. What is typed later comes with its own events.
 */
export function useEarlyText(
  input: RefObject<HTMLInputElement | null>,
  take: (field: HTMLInputElement) => void,
): void {
  const hydrated = useHydrated();
  const isTaken = useRef(false);
  useIsomorphicLayoutEffect(() => {
    const field = input.current;
    // React's strict mode runs this twice.
    if (hydrated || isTaken.current || !field || field.value === field.defaultValue) return;
    isTaken.current = true;
    take(field);
  }, []);
}
