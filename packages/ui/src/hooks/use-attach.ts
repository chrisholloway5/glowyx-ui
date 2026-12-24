"use client";

import { type RefObject, useEffect, useRef } from "react";

/**
 * Runs `attach` on the element in `ref`, and the cleanup it returns when the component unmounts or
 * `attach` changes. Also when the element itself is replaced, as a new `render` tag does: React
 * then puts another element in the same ref, and an effect that depends on the ref never hears of it.
 * Keep `attach` stable with `useCallback`.
 */
export function useAttach<E extends Element>(
  ref: RefObject<E | null>,
  attach: (element: E) => (() => void) | undefined,
): void {
  const held = useRef<{
    element: E;
    attach: unknown;
    detach: (() => void) | undefined;
  } | null>(null);

  // No dependencies on purpose: comparing after every commit is what finds the new element.
  useEffect(() => {
    const element = ref.current;
    if (held.current?.element === element && held.current?.attach === attach) return;
    held.current?.detach?.();
    held.current = element && { element, attach, detach: attach(element) };
  });

  useEffect(
    () => () => {
      held.current?.detach?.();
      held.current = null;
    },
    [],
  );
}
