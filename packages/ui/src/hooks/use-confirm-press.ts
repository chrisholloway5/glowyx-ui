"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseConfirmPressOptions {
  /** Called when a second press confirms: once for each time it was armed. */
  onConfirm: () => void;
  /**
   * How long after a press the next one counts, in milliseconds. It keeps a double click, or a hand
   * that taps twice, from confirming what the first tap only asked about. Default `500`.
   */
  wait?: number | undefined;
  /** Nothing arms or confirms, and what is armed is not any more. Default `false`. */
  disabled?: boolean | undefined;
}

export interface UseConfirmPressReturn {
  /** Whether the next press confirms. Change the button's words by it. */
  armed: boolean;
  /** Arms it without a press, for a gesture of your own. */
  arm: () => void;
  /** For each completed press, such as `onClick`: the first one arms, the next one confirms. */
  press: () => void;
  /** Goes back to the start. */
  reset: () => void;
}

/**
 * Two presses for what must not happen by accident: the first one arms the button, the second one
 * confirms. Escape, a press elsewhere, or the focus going elsewhere takes the first one back. Time
 * alone never does, so nobody has to hurry. `ref` is the element that is pressed.
 */
export function useConfirmPress(
  ref: RefObject<Element | null>,
  { onConfirm, wait = 500, disabled = false }: UseConfirmPressOptions,
): UseConfirmPressReturn {
  const [asked, setAsked] = useState(false);
  const armed = asked && !disabled;
  /** The same at once: two presses in one frame both come before the next render. */
  const now = useRef(false);
  /** When the last press was, or when the question came up for it if that took longer. */
  const last = useRef(Number.NEGATIVE_INFINITY);
  /** What it was armed on. */
  const element = useRef<Element | null>(null);

  const reset = useCallback(() => {
    now.current = false;
    last.current = Number.NEGATIVE_INFINITY;
    setAsked(false);
  }, []);

  const arm = useStableCallback(() => {
    if (disabled || now.current) return;
    now.current = true;
    last.current = performance.now();
    setAsked(true);
  });

  const press = useStableCallback(() => {
    if (disabled) return;
    const time = performance.now();
    // From the last press and not from the first: a hand that taps four times in a second means one.
    const early = time - last.current < wait;
    last.current = time;
    if (early) return;
    if (!now.current) return arm();
    now.current = false;
    setAsked(false);
    onConfirm();
  });

  useEffect(() => {
    if (!armed) return;
    const button = ref.current;
    element.current = button;
    if (!button) return;
    // A slow page may show the question long after the press, and has the second click of a double
    // click still in its queue. Nobody has read anything by then.
    last.current = performance.now();
    const page = button.ownerDocument;
    const view = page.defaultView ?? window;
    const inside = (target: EventTarget | null) => button.contains(target as Node | null);

    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      // It takes the question back, and doesn't close the dialog around it.
      event.stopPropagation();
      reset();
    };
    const elsewhere = (event: Event) => {
      if (!event.composedPath().includes(button)) reset();
    };
    const leave = (event: Event) => {
      const root = button.getRootNode() as Document | ShadowRoot;
      // Somebody who looks something up in another window finds the button as it was: it still has the
      // focus there.
      if (inside((event as FocusEvent).relatedTarget) || inside(root.activeElement)) return;
      reset();
    };

    view.addEventListener("keydown", key, true);
    page.addEventListener("pointerdown", elsewhere, true);
    // Safari doesn't focus a button that is clicked, so the focus may come to something else without
    // having left this one.
    page.addEventListener("focusin", elsewhere, true);
    button.addEventListener("focusout", leave);
    return () => {
      view.removeEventListener("keydown", key, true);
      page.removeEventListener("pointerdown", elsewhere, true);
      page.removeEventListener("focusin", elsewhere, true);
      button.removeEventListener("focusout", leave);
    };
  }, [armed, ref, reset]);

  // After every render: a button that is taken away or replaced sends no event, and a new one in its
  // place has not been pressed yet.
  useEffect(() => {
    if (asked && (disabled || element.current !== ref.current)) reset();
  });

  return { armed, arm, press, reset };
}
