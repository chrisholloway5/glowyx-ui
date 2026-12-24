"use client";

import {
  type MutableRefObject,
  type Ref,
  type RefCallback,
  useCallback,
  useInsertionEffect,
  useRef,
} from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

/** A ref that has the element, and how to take the element away from it. */
interface Holder<E> {
  ref: Ref<E>;
  undo: () => void;
}

interface Merge<E> {
  /** The refs of the last render that reached the page. */
  refs: readonly (Ref<E> | undefined)[];
  /** Who has the element, each at the place of its ref. */
  holders: (Holder<E> | undefined)[];
  element: E | null;
}

/** Runs all of them, also when one throws. The first error is thrown at the end. */
function runAll(tasks: readonly (() => void)[]): void {
  const errors: unknown[] = [];
  for (const task of tasks) {
    try {
      task();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 0) throw errors[0];
}

/** Takes the element away, last ref first: from every ref, or from those that were replaced. */
function letGo<E>(merge: Merge<E>, which: "all" | "replaced"): void {
  const leaving: (() => void)[] = [];
  merge.holders.forEach((holder, index) => {
    if (!holder || (which === "replaced" && holder.ref === merge.refs[index])) return;
    merge.holders[index] = undefined;
    leaving.unshift(holder.undo);
  });
  runAll(leaving);
}

/** Gives the element to every ref that doesn't have it yet, first ref first. */
function handOut<E>(merge: Merge<E>): void {
  const { element, holders, refs } = merge;
  if (element === null) return;
  runAll(
    refs.map((ref, index) => () => {
      if (!ref || holders[index]) return;
      if (typeof ref !== "function") {
        const object = ref as MutableRefObject<E | null>;
        object.current = element;
        holders[index] = {
          ref,
          undo: () => {
            object.current = null;
          },
        };
        return;
      }
      // Noted before the call: like React, a ref that throws hears null afterwards.
      const holder: Holder<E> = { ref, undo: () => void ref(null) };
      holders[index] = holder;
      const cleanUp: unknown = ref(element);
      if (typeof cleanUp === "function") holder.undo = cleanUp as () => void;
    }),
  );
}

/**
 * One ref that gives its element to all of `refs`: objects, functions, and `undefined` for none. It
 * is the same function in every render. When one of the refs is replaced, only that one is let go and
 * its successor set; the others keep the element.
 *
 * A ref function may return a clean-up, as in React 19. This works on React 18 too.
 */
export function useMergedRefs<E>(...refs: (Ref<E> | undefined)[]): RefCallback<E> {
  const merge = useRef<Merge<E>>({ refs: [], holders: [], element: null });

  // Before React hands out elements, and not while rendering, which may be thrown away.
  useInsertionEffect(() => {
    merge.current.refs = refs;
  });

  // The clean-up runs before any ref on the page is set, as React's own does. So a ref that moves
  // from one component to another has the new element at the end, whichever of them comes first.
  useIsomorphicLayoutEffect(() => {
    const now = merge.current;
    handOut(now);
    return () => letGo(now, "replaced");
  });

  // It returns nothing: React 18 prints an error for a ref that returns a function.
  return useCallback((element: E | null) => {
    const now = merge.current;
    now.element = element;
    if (element === null) letGo(now, "all");
    else handOut(now);
  }, []);
}
