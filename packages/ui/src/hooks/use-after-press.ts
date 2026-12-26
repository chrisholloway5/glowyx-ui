"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";

/**
 * Runs something once no button of the mouse is down. A press on Save takes the focus out of a field
 * first: a line that came below the field at that moment would move Save from under the mouse, and
 * nothing would be pressed. `element` says which page it is about. A later call, also one with null,
 * takes the place of what still waits.
 */
export function useAfterPress(
  element: RefObject<HTMLElement | null>,
): (run: (() => void) | null) => void {
  const isDown = useRef(false);
  const waiting = useRef<(() => void) | null>(null);

  useEffect(() => {
    const page = element.current?.ownerDocument;
    if (!page) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const press = () => {
      isDown.current = true;
    };
    const release = () => {
      // A click comes right behind it, or never, if the mouse has moved on to something else.
      timer = setTimeout(() => {
        isDown.current = false;
        const run = waiting.current;
        waiting.current = null;
        run?.();
      });
    };
    page.addEventListener("mousedown", press, true);
    page.addEventListener("mouseup", release, true);
    // Whoever drags a link or a picture lets go of it without a mouseup.
    page.addEventListener("dragend", release, true);
    return () => {
      clearTimeout(timer);
      waiting.current = null;
      page.removeEventListener("mousedown", press, true);
      page.removeEventListener("mouseup", release, true);
      page.removeEventListener("dragend", release, true);
    };
  }, [element]);

  return useCallback((run) => {
    waiting.current = isDown.current ? run : null;
    if (!isDown.current) run?.();
  }, []);
}
