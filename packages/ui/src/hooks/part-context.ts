"use client";

import {
  createContext,
  createElement,
  type FunctionComponent,
  type ReactNode,
  useContext,
  useRef,
} from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

interface PartProviderProps<T> {
  value: T;
  children?: ReactNode | undefined;
}

interface UsePartContext<T> {
  /** The value of the nearest provider. Without one it throws an error that names the part. */
  (part: string, options?: { optional?: false | undefined }): T;
  /** The value of the nearest provider, or `null` without one. */
  (part: string, options: { optional?: boolean | undefined }): T | null;
}

/** Stands for "no provider", since `undefined` and `null` are values that one may give. */
const nothing = Symbol("no provider");

/** Whether it is a plain object or a list. Anything else, such as a Map, may differ inside unseen. */
function isPlain(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  if (Array.isArray(value)) return true;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isSame(one: unknown, other: unknown): boolean {
  if (Object.is(one, other)) return true;
  if (!isPlain(one) || !isPlain(other) || Array.isArray(one) !== Array.isArray(other)) return false;
  const keys = Object.keys(one);
  return (
    keys.length === Object.keys(other).length &&
    keys.every((key) => Object.hasOwn(other, key) && Object.is(one[key], other[key]))
  );
}

/**
 * Makes the context of a component that has parts: a provider, and a hook that gives a part the value.
 * Call it once, outside of any component, in a file with `"use client"`.
 *
 * ```tsx
 * const [RatingProvider, useRating] = createPartContext<RatingState>("Rating");
 *
 * function Rating({ children }: { children: ReactNode }) {
 *   const [value, setValue] = useState(0);
 *   return <RatingProvider value={{ value, setValue }}>{children}</RatingProvider>;
 * }
 *
 * function RatingStar({ at }: { at: number }) {
 *   const { value, setValue } = useRating("RatingStar");
 *   …
 * }
 * ```
 *
 * Outside of a Rating, a star throws "RatingStar must be used inside Rating". A part that also works by
 * itself asks with `{ optional: true }` and gets `null` there.
 *
 * A new object with the same entries renders no part, so `value={{ value, setValue }}` needs no
 * `useMemo`. Functions among the entries have to stay the same for that: `useStableCallback` sees to it.
 */
export function createPartContext<T>(
  name: string,
): [Provider: FunctionComponent<PartProviderProps<T>>, usePart: UsePartContext<T>] {
  const Context = createContext<T | typeof nothing>(nothing);
  Context.displayName = name;

  // biome-ignore lint/correctness/noComponentHookFactories: made once for each component, outside of all.
  function Provider({ value, children }: PartProviderProps<T>) {
    const last = useRef(value);
    const kept = isSame(last.current, value) ? last.current : value;
    // Not while rendering, which may be thrown away.
    useIsomorphicLayoutEffect(() => {
      last.current = kept;
    }, [kept]);
    return createElement(Context.Provider, { value: kept }, children);
  }
  Provider.displayName = `${name}Provider`;

  // biome-ignore lint/correctness/noComponentHookFactories: as above.
  function usePart(part: string, options?: { optional?: boolean | undefined }): T | null {
    const value = useContext(Context);
    if (value !== nothing) return value;
    if (options?.optional) return null;
    throw new Error(
      `${part} must be used inside ${name}. If it is, there are two copies of ${name}, for example one from a package and one that was copied in.`,
    );
  }

  return [Provider, usePart as UsePartContext<T>];
}
