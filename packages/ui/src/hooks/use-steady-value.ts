"use client";

import { useState } from "react";

export interface UseSteadyValueOptions<T> {
  /** Says whether two values have the same content. Default `sameContent` down to `depth`. */
  equal?: ((a: T, b: T) => boolean) | undefined;
  /** How many levels of objects are looked into. Deeper down they must be the same. Default `5`. */
  depth?: number | undefined;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/** Where the two differ in a function, which no look into it can settle. */
interface Found {
  functions?: boolean | undefined;
}

function compare(
  a: unknown,
  b: unknown,
  depth: number,
  seen: Map<object, Set<object>>,
  found: Found,
): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === "function" && typeof b === "function") found.functions = true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  const kind = Object.getPrototypeOf(a);
  if (kind !== Object.getPrototypeOf(b) || depth <= 0) return false;
  // Met before on the way here: a circle, which is the same if the rest is.
  const met = seen.get(a);
  if (met?.has(b)) return true;
  if (met) met.add(b);
  else seen.set(a, new Set([b]));
  const same = (x: unknown, y: unknown) => compare(x, y, depth - 1, seen, found);

  if (Array.isArray(a)) {
    const other = b as unknown[];
    return a.length === other.length && a.every((value, i) => same(value, other[i]));
  }
  if (kind === Date.prototype) return Object.is((a as Date).getTime(), (b as Date).getTime());
  if (kind === Map.prototype) {
    const other = b as Map<unknown, unknown>;
    return (
      (a as Map<unknown, unknown>).size === other.size &&
      [...(a as Map<unknown, unknown>)].every(
        ([key, value]) => other.has(key) && same(value, other.get(key)),
      )
    );
  }
  if (kind === Set.prototype) {
    const other = b as Set<unknown>;
    return (
      (a as Set<unknown>).size === other.size && [...(a as Set<unknown>)].every((v) => other.has(v))
    );
  }
  // Anything with a class of its own may hold what doesn't show.
  if (kind !== Object.prototype && kind !== null) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key) =>
        Object.hasOwn(b, key) &&
        same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    )
  );
}

/**
 * Whether two values have the same content: plain objects, lists, dates, maps and sets are looked into,
 * `depth` levels down. Everything else, class instances too, has to be the very same. `NaN` is `NaN`,
 * and `-0` isn't `0`.
 */
export function sameContent(a: unknown, b: unknown, depth = 5): boolean {
  return compare(a, b, depth, new Map(), {});
}

/** The last value that was handed out. It is a cache, so a draw that is thrown away does no harm. */
function box<T>(first: T) {
  let kept = first;
  let warned = false;
  const warn = (why: string) => {
    if (warned || !inDevelopment()) return;
    warned = true;
    console.warn(`Glowyx UI: useSteadyValue ${why}`);
  };
  return (value: T, equal: ((a: T, b: T) => boolean) | undefined, depth: number): T => {
    if (Object.is(kept, value)) return kept;
    const found: Found = {};
    const before = performance.now();
    const same = equal ? equal(kept, value) : compare(kept, value, depth, new Map(), found);
    if (performance.now() - before > 1) {
      warn("took more than 1 ms to compare. Give it less, a smaller depth or your own equal.");
    } else if (!same && found.functions) {
      warn("found a new function inside, so it is never the same. Keep it with useStableCallback.");
    }
    if (!same) kept = value;
    return kept;
  };
}

/**
 * Hands out the same object as long as its content is the same, so that effects, memos and memoised
 * children don't run again. Nothing is copied or frozen: change an object by making a new one.
 */
export function useSteadyValue<T>(
  value: T,
  { equal, depth = 5 }: UseSteadyValueOptions<T> = {},
): T {
  // Not in state that is set while drawing: a value that is never the same would draw for ever.
  const [take] = useState(() => box(value));
  return take(value, equal, depth);
}
