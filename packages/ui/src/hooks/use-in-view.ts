"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

export interface UseInViewOptions {
  /**
   * Grows or shrinks the viewport box: one to four values in `px` or `%`, each with its unit, such
   * as `"100px 0px"`. Default `"0px"`.
   */
  rootMargin?: string | undefined;
}

const subscribeToNothing = () => () => {};
const lacksObserver = () => typeof IntersectionObserver === "undefined";
const lacksObserverOnServer = () => false;

/** Reports whether `element` is on screen, now and at each change, until the function it returns is called. */
function watch(
  element: Element | null,
  rootMargin: string | undefined,
  report: (inView: boolean) => void,
): () => void {
  if (!element) {
    // Not at once: an effect that sets state directly makes React render twice in a row.
    const timer = setTimeout(() => report(false));
    return () => clearTimeout(timer);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      const latest = entries[entries.length - 1];
      if (latest) report(latest.isIntersecting);
    },
    rootMargin === undefined ? undefined : { rootMargin },
  );
  observer.observe(element);
  return () => observer.disconnect();
}

/**
 * `true` while the element in `ref` is on screen. Starts `false`, and is `false` again once the
 * element is gone. Where the browser has no IntersectionObserver it is always `true`.
 *
 * The element may appear, change or go away later, as long as the component that calls the hook
 * renders when it does. An element that only a child component shows or hides goes unnoticed: call
 * the hook in that child.
 */
export function useInView(ref: RefObject<Element | null>, options: UseInViewOptions = {}): boolean {
  const { rootMargin } = options;
  const [inView, setInView] = useState(false);
  const unsupported = useSyncExternalStore(
    subscribeToNothing,
    lacksObserver,
    lacksObserverOnServer,
  );
  const attach = useCallback(
    (element: Element | null) => watch(element, rootMargin, setInView),
    [rootMargin],
  );
  const watched = useRef<{
    element: Element | null;
    attach: typeof attach;
    stop: () => void;
  } | null>(null);

  // No dependency list: only a look after every render finds an element that came later.
  useEffect(() => {
    // Asked again here: while a server-rendered page wakes up, unsupported is still false.
    if (lacksObserver()) return;
    const element = ref.current;
    const now = watched.current;
    if (now ? now.element === element && now.attach === attach : !element) return;
    now?.stop();
    watched.current = { element, attach, stop: attach(element) };
  });

  useEffect(
    () => () => {
      watched.current?.stop();
      watched.current = null;
    },
    [],
  );

  return unsupported || inView;
}
