"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseHoverOptions {
  /** How long the pointer has to rest before the answer turns `true`, in milliseconds. Default `0`. */
  openDelay?: number | undefined;
  /** How long after it has left the answer stays `true`, in milliseconds. Default `0`. */
  closeDelay?: number | undefined;
  /** `false` listens to nothing and answers `false`. Default `true`. */
  enabled?: boolean | undefined;
  /** Called at each change. Each `true` is followed by a `false`, also when the component goes. */
  onChange?: ((hovered: boolean) => void) | undefined;
}

/**
 * `true` while a mouse or a hovering pen rests on the element in `ref`, its children included. A finger
 * doesn't count. It is `false` on a server, and turns `false` when the element goes or is replaced.
 *
 * For looks, `hover:` does it without script, and for text that appears there is `Tooltip`. Whatever
 * hover shows, focus has to show too (WCAG 1.4.13).
 */
export function useHover(
  ref: RefObject<Element | null>,
  { openDelay = 0, closeDelay = 0, enabled = true, onChange }: UseHoverOptions = {},
): boolean {
  const [hovered, setHovered] = useState(false);
  const callChange = useStableCallback(onChange);
  // In a ref, so that a new number doesn't end a wait that has begun.
  const delays = useRef({ openDelay, closeDelay });

  useEffect(() => {
    delays.current = { openDelay, closeDelay };
  }, [openDelay, closeDelay]);

  const attach = useCallback(
    (element: Element) => {
      if (!enabled) return undefined;
      const stop = new AbortController();
      let told = false;
      /** Where the last event said the pointer is. */
      let inside = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let watcher: MutationObserver | undefined;

      const tell = (next: boolean) => {
        if (next === told) return;
        told = next;
        setHovered(next);
        callChange(next);
      };
      const unwatch = () => {
        watcher?.disconnect();
        watcher = undefined;
      };
      const forget = () => {
        clearTimeout(timer);
        unwatch();
        inside = false;
        tell(false);
      };
      const go = (next: boolean) => {
        if (next === inside) return;
        inside = next;
        clearTimeout(timer);
        if (next) watch();
        else unwatch();
        const wait = next ? delays.current.openDelay : delays.current.closeDelay;
        if (next === told) return;
        if (wait > 0) timer = setTimeout(() => tell(next), wait);
        else tell(next);
      };
      // No event comes when the element vanishes from under the pointer. Watched only that long: a
      // page can have hundreds of these.
      const watch = () => {
        watcher = new MutationObserver(() => {
          if (!element.isConnected) forget();
        });
        const root = element.getRootNode();
        watcher.observe(root, { childList: true, subtree: true });
        if (root !== element.ownerDocument) {
          watcher.observe(element.ownerDocument, { childList: true, subtree: true });
        }
      };

      const over = (event: Event) => {
        if ((event as PointerEvent).pointerType !== "touch") go(true);
      };
      const out = (event: Event) => {
        if ((event as PointerEvent).pointerType !== "touch") go(false);
      };
      const options = { passive: true, signal: stop.signal };
      // A move as well: the element may have appeared under a pointer that was there already.
      element.addEventListener("pointerenter", over, options);
      element.addEventListener("pointermove", over, options);
      element.addEventListener("pointerleave", out, options);

      return () => {
        stop.abort();
        forget();
      };
    },
    [enabled, callChange],
  );
  useAttach(ref, attach);

  return enabled && hovered;
}
