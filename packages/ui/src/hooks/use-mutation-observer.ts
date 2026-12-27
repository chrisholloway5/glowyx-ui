"use client";

import { type RefObject, useRef } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseMutationObserverOptions extends MutationObserverInit {
  /** Whether to watch. Default `true`. */
  enabled?: boolean | undefined;
}

/** Without a word about what to watch it is the children and theirs: the browser would throw. */
const DEFAULT: MutationObserverInit = { childList: true, subtree: true };

/** What to watch, or `null` when nothing is left of it. Always the same text for the same wishes. */
function keyOf({ enabled = true, ...options }: UseMutationObserverOptions): string | null {
  if (!enabled) return null;
  const { attributeFilter, attributeOldValue, characterDataOldValue, subtree } = options;
  // The browser takes a wish for old values or for some names as a wish for the kind itself.
  const {
    childList,
    attributes = attributeFilter || attributeOldValue ? true : undefined,
    characterData = characterDataOldValue || undefined,
  } = options;
  const wishes = [childList, attributes, characterData];
  if (wishes.every((wish) => wish === undefined))
    return JSON.stringify({ ...DEFAULT, subtree: subtree ?? true });
  if (!wishes.some(Boolean)) return null;
  return JSON.stringify({
    childList: childList ?? false,
    ...(attributes && {
      attributes,
      attributeOldValue: attributeOldValue ?? false,
      ...(attributeFilter && { attributeFilter: [...attributeFilter].sort() }),
    }),
    ...(characterData && { characterData, characterDataOldValue: characterDataOldValue ?? false }),
    subtree: subtree ?? false,
  });
}

/**
 * Runs `onChange` when the element in `ref` is changed: its children, its text or its attributes. It is
 * for changes that React knows nothing of, and tells of React's own as well. Without a wish in `options`
 * it watches the children and theirs. `onChange` and `options` may be written anew in every render.
 *
 * What `onChange` itself changes in the element is told again. To leave that out, call
 * `observer.takeRecords()` after it.
 */
export function useMutationObserver(
  ref: RefObject<Element | null>,
  onChange: (records: MutationRecord[], observer: MutationObserver) => void,
  options: UseMutationObserverOptions = {},
): void {
  const report = useStableCallback(onChange);
  const watch = useRef<{ element: Element; key: string; observer: MutationObserver } | null>(null);
  const key = keyOf(options);

  // No dependencies on purpose: comparing after every commit is what finds a replaced element.
  useIsomorphicLayoutEffect(() => {
    const element = key === null ? null : ref.current;
    const held = watch.current;
    if (held ? held.element === element && held.key === key : !element) return;
    // What the old one has seen but not told yet would be lost with it.
    const untold = element && held ? held.observer.takeRecords() : [];
    held?.observer.disconnect();
    watch.current = null;
    if (!element || key === null) return;
    const observer = new MutationObserver((records) => report(records, observer));
    observer.observe(element, JSON.parse(key));
    watch.current = { element, key, observer };
    if (!held || untold.length === 0) return;
    // Told as the browser does it: an error in `onChange` is one for the console, not the end of the page.
    queueMicrotask(() => {
      if (watch.current) report(untold, observer);
    });
  });

  useIsomorphicLayoutEffect(
    () => () => {
      watch.current?.observer.disconnect();
      watch.current = null;
    },
    [],
  );
}
