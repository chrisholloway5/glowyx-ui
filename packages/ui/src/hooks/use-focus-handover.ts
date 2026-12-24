"use client";

import { type RefObject, useEffect, useRef } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

/**
 * Keeps the focus in a component whose parts take each other's place. A button that is replaced takes
 * the focus with it, and somebody with a keyboard starts again at the top of the page. When `part`
 * changes and what had the focus inside `root` has gone, the focus goes to what `find` returns. A focus
 * that is elsewhere stays there.
 */
export function useFocusHandover(
  root: RefObject<HTMLElement | null>,
  part: unknown,
  find: () => HTMLElement | null | undefined,
): void {
  const focused = useRef<Element | null>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const onFocusIn = (event: FocusEvent) => {
      focused.current = event.target as Element;
    };
    const onFocusOut = ({ target }: FocusEvent) => {
      // Later: some browsers also send this for an element that is just being taken away.
      queueMicrotask(() => {
        const left = target as Element;
        const { activeElement } = left.getRootNode() as Document | ShadowRoot;
        if (focused.current === left && left.isConnected && activeElement !== left) {
          focused.current = null;
        }
      });
    };
    element.addEventListener("focusin", onFocusIn);
    element.addEventListener("focusout", onFocusOut);
    return () => {
      element.removeEventListener("focusin", onFocusIn);
      element.removeEventListener("focusout", onFocusOut);
    };
  }, [root]);

  const handOver = useStableCallback(() => {
    // It may have gone some time ago, and the focus be at work in another place by now.
    const { activeElement, body } = root.current?.ownerDocument ?? {};
    if (!activeElement || activeElement === body) find()?.focus();
  });
  useIsomorphicLayoutEffect(() => {
    if (!focused.current || focused.current.isConnected) return;
    focused.current = null;
    handOver();
  }, [part, handOver]);
}
