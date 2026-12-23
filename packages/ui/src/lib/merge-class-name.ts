/**
 * Joins a component's classes with the caller's `className`.
 * Kept free of "use client" so any module can import it.
 */
import { cn } from "cn";

export type ClassName<State> = string | ((state: State) => string | undefined) | undefined;

/** Our classes first, then the caller's, whether they passed a string or Base UI's state function. */
export function mergeClassName<State>(
  base: string | string[],
  className: ClassName<State>,
): (state: State) => string {
  return (state) => cn(base, typeof className === "function" ? className(state) : className);
}
