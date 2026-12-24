"use client";

import { type DependencyList, type EffectCallback, useEffect, useLayoutEffect } from "react";

/**
 * `useLayoutEffect` without the warning that React 18 prints for each one a server renders. Use it to
 * measure something and correct it before it is painted; for all else `useEffect` is right.
 *
 * A server runs neither, so what depends on a size still needs a first look without one.
 */
export const useIsomorphicLayoutEffect: (
  effect: EffectCallback,
  dependencies?: DependencyList,
) => void =
  // The document, not the window: some servers at the edge define a window.
  typeof document === "undefined" ? useEffect : useLayoutEffect;
