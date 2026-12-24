"use client";

import { type RefObject, useRef, useState, version } from "react";
import { flushSync } from "react-dom";
import { useHydrated } from "./use-hydrated.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { usePageVisible } from "./use-page-visible.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseEnterExitOptions {
  /** Also plays the way in when the component first appears already open. Default `false`. */
  initial?: boolean | undefined;
  /** Called once the element is gone. Not when the whole component goes. */
  onExited?: (() => void) | undefined;
}

export interface UseEnterExitReturn {
  /** Whether to draw the element: while it is open, and until its way out has ended. */
  mounted: boolean;
  /** For the element: the attributes that CSS moves it by, and `inert` while it leaves. */
  motionProps: {
    "data-open"?: "" | undefined;
    "data-closed"?: "" | undefined;
    "data-starting-style"?: "" | undefined;
    "data-ending-style"?: "" | undefined;
    inert?: boolean | undefined;
  };
}

// React 18 hands `inert` on as it is, and React 19 takes "" for false.
const inert = (Number.parseInt(version, 10) < 19 ? "" : true) as boolean;

/** The element's own animations and transitions that will end by themselves. */
const moving = (element: Element | null) =>
  // Not the children's: only what moves the element says when it may go.
  (element?.getAnimations?.() ?? []).filter(
    ({ playState, effect }) =>
      playState === "running" &&
      Number(effect?.getComputedTiming?.().endTime ?? 0) < Number.POSITIVE_INFINITY,
  );

/**
 * Keeps an element on the page until its way out has been drawn, however long the CSS makes that.
 * Draw it while `mounted` is true, and spread `motionProps` on it: they are the same data attributes
 * as on the library's popups, so the same classes work.
 */
export function useEnterExit(
  open: boolean,
  ref: RefObject<HTMLElement | null>,
  { initial = false, onExited }: UseEnterExitOptions = {},
): UseEnterExitReturn {
  const hydrated = useHydrated();
  const visible = usePageVisible();
  const [present, setPresent] = useState(open);
  // A page from a server shows the element already: a way in would hide it again.
  const [starting, setStarting] = useState(open && initial && hydrated);
  const skipEntry = useRef(open && !initial);
  const leaving = useRef(false);
  const exited = useStableCallback(onExited);

  if (open && !present) {
    setPresent(true);
    setStarting(true);
  }
  if (!open && starting) setStarting(false);

  useIsomorphicLayoutEffect(() => {
    if (!skipEntry.current) return;
    skipEntry.current = false;
    // A transition needs a first style to start from, but keyframes run as soon as they are drawn.
    for (const animation of moving(ref.current)) animation.finish();
  }, [ref]);

  useIsomorphicLayoutEffect(() => {
    if (!starting) return;
    // Asking for the size makes the browser take the starting style in. The next one, still before
    // the paint, is then a change, which a transition can run on.
    ref.current?.getBoundingClientRect();
    setStarting(false);
  }, [starting, ref]);

  const ending = present && !open;
  useIsomorphicLayoutEffect(() => {
    if (!ending) return;
    leaving.current = true;
    let stopped = false;
    const wait = (first: boolean) => {
      // A hidden tab draws nothing, so nothing in it would ever end.
      const running = visible ? moving(ref.current) : [];
      if (running.length > 0) {
        // A cancelled one says so by failing, and another may have taken its place.
        void Promise.allSettled(running.map(({ finished }) => finished)).then(() => {
          if (!stopped) wait(false);
        });
      } else if (first) {
        setPresent(false);
      } else {
        // At once: after keyframes the element would show whole for a frame.
        flushSync(() => setPresent(false));
      }
    };
    wait(true);
    return () => {
      stopped = true;
    };
  }, [ending, visible, ref]);

  useIsomorphicLayoutEffect(() => {
    if (open) leaving.current = false;
    if (open || present || !leaving.current) return;
    leaving.current = false;
    exited();
  }, [open, present, exited]);

  return {
    mounted: open || present,
    motionProps: {
      ...(open ? { "data-open": "" } : { "data-closed": "" }),
      ...(starting && { "data-starting-style": "" }),
      ...(ending && { "data-ending-style": "", inert }),
    },
  };
}
