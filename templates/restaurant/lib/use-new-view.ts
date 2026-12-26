import { type RefObject, useEffect, useRef } from "react";

/**
 * For a page that shows something else after a press, without another address being loaded: it begins at the top
 * again, and the focus goes to the new title, so that a screen reader reads on from there.
 */
export function useNewView(view: string): RefObject<HTMLHeadingElement | null> {
  const title = useRef<HTMLHeadingElement>(null);
  const last = useRef(view);
  useEffect(() => {
    if (last.current === view) return;
    last.current = view;
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [view]);
  return title;
}
