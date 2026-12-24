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

/**
 * Whether an element is in the window or close to it now, and whether it has been there for a moment,
 * which stays true.
 */
export function useNear(ref: RefObject<Element | null>): { here: boolean; near: boolean } {
  const [here, setHere] = useState(false);
  const [near, setNear] = useState(false);
  useEffect(() => (ref.current ? watch(ref.current, setHere) : undefined), [ref]);
  useEffect(() => {
    if (!here || near) return;
    const timer = setTimeout(() => setNear(true), REST);
    return () => clearTimeout(timer);
  }, [here, near]);
  return { here, near };
}
