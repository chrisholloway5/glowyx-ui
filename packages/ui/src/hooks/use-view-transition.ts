"use client";

import { startTransition, useReducer, useRef } from "react";
import { flushSync } from "react-dom";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useMotionScope } from "./use-motion-scope.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

/** An element that can carry a name, or a function that gives the one that is there now. */
export type ViewTransitionTarget =
  HTMLElement | SVGElement | null | undefined | (() => HTMLElement | SVGElement | null | undefined);

export interface ViewTransitionOptions {
  /**
   * Gives elements a `view-transition-name` for this one run, so that the browser moves them by
   * themselves. A function is asked twice: before the change for the old element, and after it for the new
   * one.
   */
  names?: Readonly<Record<string, ViewTransitionTarget>> | undefined;
  /** Kinds of change for your CSS, as in `:active-view-transition-type(back)`. */
  types?: readonly string[] | undefined;
}

/** `"finished"` after the whole run, `"skipped"` when nothing moved or a newer one cut it short. */
export type ViewTransitionResult = "finished" | "skipped";

export interface UseViewTransitionReturn {
  /** Makes the change and moves the page over to it. Fails with the error of the change. */
  transition: (
    update: () => unknown,
    options?: ViewTransitionOptions,
  ) => Promise<ViewTransitionResult>;
  /** `true` from the call until the last run is through. */
  running: boolean;
}

interface Run {
  /** Makes the change, if nobody has yet. */
  make: () => Promise<void>;
  /** Takes the names from the elements. */
  unname: () => void;
}

/** The newest run on the page. The browser has one at a time, whichever component began it. */
let latest: Run | null = null;

function giveNames(names: ViewTransitionOptions["names"] = {}): () => void {
  const undo = Object.entries(names).map(([name, target]) => {
    const element = typeof target === "function" ? target() : target;
    if (!element) return undefined;
    const { style } = element;
    const before = style.viewTransitionName;
    // An id that begins with a digit or has a colon is no name in CSS as it stands.
    style.viewTransitionName = CSS.escape(name);
    const given = style.viewTransitionName;
    return () => {
      if (style.viewTransitionName === given) style.viewTransitionName = before;
    };
  });
  return () => {
    // Once: a newer run may have given the same name to the same element. And the last one first, as an
    // element may have got two.
    for (const one of undo.splice(0).reverse()) one?.();
  };
}

function start(update: () => Promise<void>, types: readonly string[] | undefined) {
  // Asked for in this way, as older versions of TypeScript don't know the name.
  const known = Reflect.get(globalThis, "ViewTransition") as { prototype: object } | undefined;
  // A browser that doesn't know the types throws at the object.
  return types && known && "types" in known.prototype
    ? document.startViewTransition({ update, types: [...types] })
    : document.startViewTransition(update);
}

/**
 * Moves the page from its old look to a new one with the browser's own view transitions, and lets an
 * element grow out of another one.
 *
 * The change is always made, and once. Nothing moves where the browser has no view transitions, in a
 * hidden tab, with reduced motion and in a part of the page that is paused.
 */
export function useViewTransition(): UseViewTransitionReturn {
  const reduced = useReducedMotion();
  const paused = useMotionScope()?.paused;
  const [runs, count] = useReducer((now: number, more: number) => now + more, 0);
  const [drawing, draw] = useReducer((now: number) => now + 1, 0);
  const waiting = useRef<{ here: boolean; tell: (() => void)[] }>({ here: false, tell: [] });

  // Runs with each drawing that was asked for.
  useIsomorphicLayoutEffect(() => {
    const now = waiting.current;
    const tell = () => {
      for (const one of now.tell.splice(0)) one();
    };
    now.here = true;
    tell();
    // The change may take this component away too, and then it is drawn as well.
    return () => {
      now.here = false;
      tell();
    };
  }, [drawing]);

  /**
   * Waits until React has drawn all that was set before, also what a router sets with low priority: that is
   * drawn together. Not for ever, as something in it may still be loading.
   */
  const drawn = (longest: number) =>
    new Promise<void>((resolve) => {
      const { here, tell } = waiting.current;
      setTimeout(resolve, here ? longest : 100);
      tell.push(resolve);
      startTransition(() => draw());
    });

  const transition = useStableCallback(
    async (
      update: () => unknown,
      { names, types }: ViewTransitionOptions = {},
    ): Promise<ViewTransitionResult> => {
      const isStill =
        reduced ||
        paused ||
        typeof document.startViewTransition !== "function" ||
        document.visibilityState === "hidden";
      let made: Promise<void> | undefined;
      const make = async () => {
        const answer = flushSync(update);
        const takesTime = typeof (answer as PromiseLike<unknown> | undefined)?.then === "function";
        if (takesTime) await answer;
        if (takesTime || !isStill) await drawn(takesTime ? 500 : 100);
      };
      if (isStill) {
        // As late as with a browser that moves it, which also lets an effect ask for it.
        await null;
        await make();
        return "skipped";
      }

      // React can't draw at once in an effect, nor in the change of the run before, which may have asked for
      // this one.
      if (latest) await null;
      // The run before ends here. If its change is still to come, it is made now, so that this one
      // begins with the page as it should be.
      latest?.make().catch(() => {});
      latest?.unname();

      const run: Run = {
        make: () => {
          made ??= make();
          return made;
        },
        unname: () => {},
      };
      latest = run;
      count(1);
      try {
        run.unname = giveNames(names);
        const view = start(async () => {
          try {
            await run.make();
            if (latest !== run) return;
            // Two elements with one name at one time, and the browser moves nothing.
            run.unname();
            run.unname = giveNames(names);
          } catch {
            // It reaches whoever called, below. From here the browsers report it once, twice or never.
            view.skipTransition();
          }
        }, types);
        const moved = view.ready.then(
          () => true,
          () => false,
        );
        await view.finished.catch(() => {});
        await run.make();
        return (await moved) && latest === run ? "finished" : "skipped";
      } finally {
        run.unname();
        if (latest === run) latest = null;
        count(-1);
      }
    },
  );

  return { transition, running: runs > 0 };
}
