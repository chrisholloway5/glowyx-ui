"use client";

import { createContext, useContext } from "react";

export interface MotionScopeValue {
  /** Whether everything inside has been asked to stand still. */
  paused: boolean;
  /** Asks everything inside to stand still, or to go on. */
  setPaused(next: boolean): void;
}

/**
 * Says to all that moves inside a part of the page whether somebody has paused it. Whoever provides it
 * inside another scope passes on `paused` when either of the two is.
 */
export const MotionScopeContext = createContext<MotionScopeValue | null>(null);

/**
 * Whether the page, or the part of it this component is in, has been asked to stand still, and how to
 * ask. `null` where nothing provides a scope: then only your own `paused` counts.
 */
export function useMotionScope(): MotionScopeValue | null {
  return useContext(MotionScopeContext);
}
