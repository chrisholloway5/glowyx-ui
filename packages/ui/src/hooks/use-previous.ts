"use client";

import { useState } from "react";

export interface UsePreviousOptions<T> {
  /** What is returned until the value changes for the first time. Default `undefined`. */
  initial?: T | undefined;
  /**
   * Whether two values count as the same. Needed for objects made anew in each render. Of several
   * equal ones the first is kept, so compare every part you want to read. Default `Object.is`.
   */
  isEqual?: ((a: T, b: T) => boolean) | undefined;
}

/**
 * The value that `value` had before its last change. It isn't the value of the last render: it stays
 * when the component renders again for another reason.
 *
 * An object or a list made anew in each render counts as a change every time, and React stops with
 * "Too many re-renders". Pass `isEqual` for those, or a part of it that is a text or a number.
 */
export function usePrevious<T>(value: T, options: UsePreviousOptions<T> & { initial: T }): T;
export function usePrevious<T>(value: T, options?: UsePreviousOptions<T>): T | undefined;
export function usePrevious<T>(
  value: T,
  { initial, isEqual = Object.is }: UsePreviousOptions<T> = {},
): T | undefined {
  // In state, not in a ref: a render that React throws away then leaves no trace.
  const [held, setHeld] = useState({ value, previous: initial });
  if (isEqual(held.value, value)) return held.previous;
  // While rendering, so that React starts again at once and never shows the old answer.
  setHeld({ value, previous: held.value });
  return held.value;
}
