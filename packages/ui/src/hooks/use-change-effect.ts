"use client";

import { type EffectCallback, useEffect, useRef } from "react";
import { useStableCallback } from "./use-stable-callback.js";

interface Held<Values> {
  values: Values;
  /** The values that the last run got, and what it has returned. */
  before?: Values | undefined;
  cleanup?: ReturnType<EffectCallback> | undefined;
  /** Whether that was called because the component went, or was hidden. */
  isUndone?: boolean | undefined;
}

/**
 * Runs `effect` when one of `dependencies` changes, and not when the component appears. It gets the
 * values from before the change, and may return a clean-up, which runs before the next change and when
 * the component goes.
 *
 * For what follows from a change that comes from outside, such as a new price or another address. What
 * a press does belongs into its own handler.
 */
export function useChangeEffect<const Values extends readonly unknown[]>(
  effect: (previous: Values) => ReturnType<EffectCallback>,
  dependencies: Values,
): void {
  const held = useRef<Held<Values> | null>(null);
  const run = useStableCallback(effect);

  // After every commit on purpose: in a list of its own the clean-up would run at each new array.
  useEffect(() => {
    const now = held.current;
    if (!now) {
      held.current = { values: dependencies };
      return;
    }
    const isSame =
      now.values.length === dependencies.length &&
      now.values.every((value, i) => Object.is(value, dependencies[i]));
    // Shown again after React had hidden it (Activity): what was undone is done once more.
    if (isSame && !now.isUndone) return;
    const before = isSame ? (now.before as Values) : now.values;
    if (!now.isUndone) now.cleanup?.();
    // Before the run: one that throws isn't tried again.
    const next: Held<Values> = { values: dependencies, before };
    held.current = next;
    next.cleanup = run(before);
  });

  useEffect(
    () => () => {
      const now = held.current;
      if (!now?.cleanup || now.isUndone) return;
      now.isUndone = true;
      now.cleanup();
    },
    [],
  );
}
