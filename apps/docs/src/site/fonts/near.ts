"use client";

import { type RefObject, useEffect, useState } from "react";

/** A little before it comes into the window. Not more: each font is a file or two. */
const MARGIN = "160px 0px";
/** Somebody who scrolls past at full speed asks for nothing. */
const REST = 120;

type Seen = (near: boolean) => void;
const waiting = new WeakMap<Element, Seen>();
let observer: IntersectionObserver | undefined;

/** One observer for all: a page has more than a hundred of these. */
function watch(element: Element, seen: Seen): () => void {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) waiting.get(target)?.(isIntersecting);
    },
    { rootMargin: MARGIN },
  );
  waiting.set(element, seen);
  observer.observe(element);
  return () => {
    waiting.delete(element);
    observer?.unobserve(element);
  };
}

/** Whether an element has been in the window, or close to it, for a moment. It stays true. */
export function useNear(ref: RefObject<Element | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (near || !element) return;
    let timer: ReturnType<typeof setTimeout>;
    const stop = watch(element, (now) => {
      clearTimeout(timer);
      if (now) timer = setTimeout(() => setNear(true), REST);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [ref, near]);
  return near;
}
