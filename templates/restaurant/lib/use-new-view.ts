import { type RefCallback, useCallback, useEffect, useRef } from "react";

export interface NewView {
  /** For the title of each view. */
  titleRef: RefCallback<HTMLHeadingElement>;
  /** For a view that stays, but whose title changes after a press that takes its own button away. */
  focusTitle: () => void;
}

/**
 * For a page that shows something else after a press, without another address being loaded: it begins at the top
 * again, and the focus goes to the new title, so that a screen reader reads on from there and everybody sees what
 * became of their press. The title may come a moment later, when the code of its view is there.
 */
export function useNewView(view: string): NewView {
  const title = useRef<HTMLHeadingElement>(null);
  const last = useRef(view);
  const isAwaited = useRef(false);

  const focusTitle = useCallback(() => {
    window.scrollTo(0, 0);
    isAwaited.current = title.current === null;
    title.current?.focus({ preventScroll: true });
  }, []);
  const titleRef = useCallback(
    (element: HTMLHeadingElement | null) => {
      title.current = element;
      if (element && isAwaited.current) focusTitle();
    },
    [focusTitle],
  );

  useEffect(() => {
    if (last.current === view) return;
    last.current = view;
    focusTitle();
  }, [view, focusTitle]);
  return { titleRef, focusTitle };
}
