"use client";

import {
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
  useCallback,
  useState,
} from "react";
import { useAttach } from "./use-attach.js";

export interface UseComposingReturn {
  /** `true` while a word is being put together in the element or below it. */
  composing: boolean;
  /**
   * Whether this press belongs to the word being put together, the Enter that ends it too. Ask it
   * before acting on a key.
   */
  isComposing: (event: KeyboardEvent | ReactKeyboardEvent) => boolean;
}

function isComposing(event: KeyboardEvent | ReactKeyboardEvent): boolean {
  const native = "nativeEvent" in event ? event.nativeEvent : event;
  // Safari ends composing before the Enter arrives, and only the old code 229 still tells.
  return native.isComposing || native.keyCode === 229;
}

/**
 * Tells whether somebody is putting a Japanese, Chinese or Korean word together in any field in the
 * element, so that Enter doesn't send. `composing` is `false` on a server.
 */
export function useComposing<E extends HTMLElement>(ref: RefObject<E | null>): UseComposingReturn {
  const [composing, setComposing] = useState(false);

  const attach = useCallback((element: E) => {
    const stop = new AbortController();
    let watcher: MutationObserver | undefined;
    const end = () => {
      watcher?.disconnect();
      watcher = undefined;
      setComposing(false);
    };
    const begin = (event: Event) => {
      setComposing(true);
      const field = event.target as Node;
      watcher?.disconnect();
      // A field that goes takes its word along, and not every browser says so.
      watcher = new MutationObserver(() => {
        if (!field.isConnected) end();
      });
      watcher.observe(element.getRootNode(), { childList: true, subtree: true });
    };
    const options = { signal: stop.signal };
    element.addEventListener("compositionstart", begin, options);
    element.addEventListener("compositionend", end, options);
    element.addEventListener("focusout", end, options);
    return () => {
      stop.abort();
      end();
    };
  }, []);
  useAttach(ref, attach);

  return { composing, isComposing };
}
