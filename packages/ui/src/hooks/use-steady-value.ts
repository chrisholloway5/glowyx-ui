"use client";

import { useState } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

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

/** Whether the two differ in a function or an element, which are new at each draw. */
interface Found {
  isNew?: boolean | undefined;
}

const isElement = (value: object) => "$$typeof" in value;

function compare(
  a: unknown,
  b: unknown,
  depth: number,
  seen: Map<object, Set<object>>,
  found: Found,
): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === "function" && typeof b === "function") found.isNew = true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  // Never looked into: in development they hold more than in production.
  if (isElement(a) && isElement(b)) {
    found.isNew = true;
    return false;
  }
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
    // In a copy, as `every` passes over places with nothing in them.
    return a.length === other.length && [...a].every((value, i) => same(value, other[i]));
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
 * `depth` levels down. Everything else, class instances and elements too, has to be the very same. `NaN`
 * is `NaN`, and `-0` isn't `0`.
 */
export function sameContent(a: unknown, b: unknown, depth = 5): boolean {
  return compare(a, b, depth, new Map(), {});
}

/** So many slow comparisons in a row are no accident, such as a computer that is busy elsewhere. */
const SLOW = 3;

/** The values that were handed out. */
function box<T>(first: T) {
  /** What is on the page. */
  let shown = first;
  /** What the last draw got. It may wait, or be thrown away, and must not take the place of `shown`. */
  let drawn = first;
  let slow = 0;
  let warned = false;
  const warn = (why: string) => {
    if (warned || !inDevelopment()) return;
    warned = true;
    console.warn(`Glowyx UI: useSteadyValue ${why}`);
  };
  return {
    take(value: T, equal: ((a: T, b: T) => boolean) | undefined, depth: number): T {
      const isSame = (kept: T) => {
        if (Object.is(kept, value)) return true;
        const found: Found = {};
        const before = performance.now();
        const same = equal ? equal(kept, value) : compare(kept, value, depth, new Map(), found);
        slow = performance.now() - before > 1 ? slow + 1 : 0;
        if (!same && found.isNew) {
          warn(
            "found a new function or element inside, so it is never the same. Keep a function with useStableCallback, an element with useMemo.",
          );
        } else if (slow === SLOW) {
          warn("takes more than 1 ms to compare. Give it less, a smaller depth or your own equal.");
        }
        return same;
      };
      if (isSame(shown)) return shown;
      if (drawn === shown || !isSame(drawn)) drawn = value;
      return drawn;
    },
    show(value: T) {
      shown = value;
    },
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
  const [kept] = useState(() => box(value));
  const steady = kept.take(value, equal, depth);
  useIsomorphicLayoutEffect(() => kept.show(steady), [kept, steady]);
  return steady;
}
