"use client";

import { type RefObject, useCallback, useRef, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useReducedMotion } from "./use-reduced-motion.js";

/**
 * - `auto`: as the server sent it. The CSS animation runs from first paint, with no script.
 * - `armed`: off screen and not seen yet. The animation is off and the pieces are held hidden.
 * - `playing`: scrolled into view, so the animation runs again from its start.
 * - `done`: finished. The animation is off, so nothing can restart it.
 */
export type RevealState = "auto" | "armed" | "playing" | "done";

export interface UseRevealOptions {
  /** Arm the reveal again each time the element leaves the screen. Default `false`. */
  replay?: boolean | undefined;
  /** What is being revealed, as a plain value. When it changes, the reveal runs again from its start. */
  subject?: string | number | undefined;
}

/** What a focus ring is drawn round. `-1` is left out: dialogs and `<main>` take focus for their own reasons. */
const control = "a[href],button,summary,[tabindex]:not([tabindex='-1'])";

/** A reveal, or something of the caller's that will end: not a spinner, and not a transition. */
const ends = (animation: Animation) =>
  "animationName" in animation && animation.effect?.getComputedTiming().endTime !== Infinity;

/**
 * Plays a CSS reveal once, when its element is first seen. Returns the state, for the root's
 * `data-reveal`, and `settle`, which the piece that finishes last calls from `onAnimationEnd`.
 * Keyboard focus on the link or button that holds the element finishes the reveal at once.
 */
export function useReveal(
  ref: RefObject<Element | null>,
  { replay = false, subject }: UseRevealOptions = {},
): [state: RevealState, settle: () => void] {
  const [state, setState] = useState<RevealState>("auto");
  const [shown, setShown] = useState(subject);
  const seen = useRef(false);

  // During render, not in an effect: the new subject is never painted finished first.
  if (!Object.is(subject, shown)) {
    setShown(subject);
    setState((now) => (now === "armed" ? now : "auto"));
  }

  // Under reduced motion nothing runs, so nobody would call settle, and everything that has been read
  // would play as soon as the setting goes off.
  const reduced = useReducedMotion();
  if (reduced && (state === "auto" || state === "playing")) setState("done");

  const settle = useCallback(() => {
    setState((now) => (now === "armed" ? now : "done"));
  }, []);

  const attach = useCallback(
    (element: Element) => {
      // It ended before hydration, or never ran: nobody will call settle.
      if (element.getAnimations?.({ subtree: true }).some(ends) === false) settle();

      // Someone tabbing in must see where they are, so even a held reveal shows whole.
      const page = element.ownerDocument;
      const onFocus = () => {
        if (!element.closest(control)?.matches(":focus-visible")) return;
        seen.current = true;
        setState("done");
      };
      page.addEventListener("focusin", onFocus);

      let observer: IntersectionObserver | undefined;
      if (typeof IntersectionObserver !== "undefined" && (replay || !seen.current)) {
        observer = new IntersectionObserver((entries) => {
          const latest = entries[entries.length - 1];
          if (!latest) return;
          if (!latest.isIntersecting) {
            if (replay || !seen.current) {
              // Held, so it has to be seen again, even if `replay` is turned off meanwhile.
              seen.current = false;
              setState("armed");
            }
            return;
          }
          seen.current = true;
          setState((now) => (now === "armed" ? "playing" : now));
          if (!replay) observer?.disconnect();
        });
        observer.observe(element);
      }

      return () => {
        page.removeEventListener("focusin", onFocus);
        observer?.disconnect();
      };
    },
    [replay, settle],
  );
  useAttach(ref, attach);

  return [state, settle];
}
