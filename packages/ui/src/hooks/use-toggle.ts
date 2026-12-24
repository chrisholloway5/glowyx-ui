"use client";

import { type Dispatch, type SetStateAction, useCallback, useReducer } from "react";

// TypeScript has it by itself since 5.4. The type check of an app with an older one reads this file too.
type NoInfer<T> = [T][T extends unknown ? 0 : never];

/**
 * On and off, or the next of a few values: `useToggle(false)`, or `useToggle(["list", "board"])`,
 * which begins with the first unless a second argument names another. Returns the value, a function
 * that goes to the next one, and one that sets it, as `useState` does.
 *
 * `toggle` ignores what it is given, so `onClick={toggle}` is safe. Both functions stay the same in
 * every render.
 */
export function useToggle(
  initial?: boolean,
): [value: boolean, toggle: () => void, setValue: Dispatch<SetStateAction<boolean>>];
export function useToggle<const T>(
  values: readonly T[],
  initial?: NoInfer<T>,
): [value: T, next: () => void, setValue: Dispatch<SetStateAction<T>>];
export function useToggle(
  first: boolean | readonly unknown[] = false,
  initial?: unknown,
): [never, () => void, Dispatch<SetStateAction<unknown>>] {
  // React runs it while rendering, so it always works with the newest value and the newest list.
  const step = (value: unknown, action: { set: SetStateAction<unknown> } | "next") => {
    if (action !== "next") return typeof action.set === "function" ? action.set(value) : action.set;
    if (typeof first === "boolean") return !value;
    // A value that has left the list is at -1, so the first comes next. An empty list has no next.
    return first.length > 0 ? first[(first.indexOf(value) + 1) % first.length] : value;
  };

  const [value, dispatch] = useReducer(step, undefined, () => {
    if (typeof first === "boolean") return first;
    if (initial !== undefined) return initial;
    if (first.length === 0) {
      throw new Error(
        "Glowyx UI: useToggle got an empty list and no first value. Give it at least one value to begin with.",
      );
    }
    return first[0];
  });

  const toggle = useCallback(() => dispatch("next"), []);
  const setValue = useCallback((set: SetStateAction<unknown>) => dispatch({ set }), []);
  return [value as never, toggle, setValue];
}
