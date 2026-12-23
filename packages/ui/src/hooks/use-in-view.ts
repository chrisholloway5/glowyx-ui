"use client";

import { type RefObject, useEffect, useState } from "react";

export interface UseInViewOptions {
  /** Grows or shrinks the viewport box, in CSS margin syntax. Default `"0px"`. */
  rootMargin?: string | undefined;
}

/**
 * `true` while the element in `ref` is on screen. Starts `false`, and turns
 * `true` straight away where the browser has no IntersectionObserver.
 */
export function useInView(ref: RefObject<Element | null>, options: UseInViewOptions = {}): boolean {
  const { rootMargin } = options;
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const latest = entries[entries.length - 1];
        if (latest) setInView(latest.isIntersecting);
      },
      rootMargin === undefined ? undefined : { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}
