"use client";

import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface UseInViewOptions {
  /**
   * Grows or shrinks the viewport box: one to four values in `px` or `%`, each with its unit, such
   * as `"100px 0px"`. Default `"0px"`.
   */
  rootMargin?: string | undefined;
  /** The scrolling box to measure against. Default the window. */
  root?: RefObject<Element | null> | undefined;
  /**
   * How much of the element must be seen, from 0 to 1. For an element larger than the window, or than
   * `root`, how much of that it must fill. Default `0`: any part will do.
   */
  amount?: number | undefined;
  /** Stops watching once the element has been seen, and stays `true` for good. Default `false`. */
  once?: boolean | undefined;
  /** The answer before the first look, and in a server's HTML. Default `false`. */
  initial?: boolean | undefined;
  /**
   * Called after each change of the answer, but not when the first look only confirms `initial`. The
   * entry is `null` when the element is gone or the browser has no IntersectionObserver.
   */
  onInViewChange?: ((inView: boolean, entry: IntersectionObserverEntry | null) => void) | undefined;
}

type Report = (inView: boolean, entry: IntersectionObserverEntry | null) => void;

interface Area {
  element: Element | null;
  root: Element | null;
  rootMargin: string | undefined;
  amount: number;
}

const subscribeToNothing = () => () => {};
const lacksObserver = () => typeof IntersectionObserver === "undefined";
const lacksObserverOnServer = () => false;

/** Each a fifth less than the one before, down to a thousandth: an element that grows passes some. */
const STEPS = Array.from({ length: 32 }, (_, step) => 0.8 ** step);

/** The share of the element that has to be seen for `amount` of what can be seen of it at once. */
function neededShare(amount: number, entry: IntersectionObserverEntry): number {
  const { width, height } = entry.boundingClientRect;
  // A frame from another site isn't told the size of the window round it.
  const room = entry.rootBounds ?? { width: window.innerWidth, height: window.innerHeight };
  const fits = (space: number, size: number) => (size > space ? space / size : 1);
  return amount * fits(room.width, width) * fits(room.height, height);
}

/** Reports whether the element is in view, now and at each change, until the function it returns is called. */
function watch({ element, root, rootMargin, amount }: Area, report: Report): () => void {
  if (!element) {
    // Not at once: an effect that sets state directly makes React render twice in a row.
    const timer = setTimeout(() => report(false, null));
    return () => clearTimeout(timer);
  }
  let observer: IntersectionObserver | undefined;
  let needed = amount;

  function start(element: Element) {
    observer?.disconnect();
    observer = new IntersectionObserver(look, {
      ...(root && { root }),
      ...(rootMargin !== undefined && { rootMargin }),
      ...(amount > 0 && { threshold: [0, needed * 0.99, ...STEPS] }),
    });
    observer.observe(element);
  }

  function look(entries: IntersectionObserverEntry[]) {
    const latest = entries[entries.length - 1];
    if (!latest || !element) return;
    if (amount > 0) {
      const share = neededShare(amount, latest);
      if (Math.abs(share - needed) > 0.0001) {
        // The sizes are only known now. The new observer looks at once, and reports then.
        needed = share;
        start(element);
        return;
      }
    }
    // A hair less will do: a place between two pixels keeps an element from ever being seen whole.
    report(latest.isIntersecting && latest.intersectionRatio >= needed * 0.98, latest);
  }

  start(element);
  return () => observer?.disconnect();
}

/**
 * `true` while the element in `ref` is on screen. Starts `false`, and is `false` again once the
 * element is gone. Where the browser has no IntersectionObserver it is always `true`.
 *
 * The element may appear, change or go away later, as long as the component that calls the hook
 * renders when it does. An element that only a child component shows or hides goes unnoticed: call
 * the hook in that child. The same holds for `root`.
 */
export function useInView(ref: RefObject<Element | null>, options: UseInViewOptions = {}): boolean {
  const { rootMargin, root, once = false, initial = false, onInViewChange } = options;
  const amount = Math.min(1, Math.max(0, options.amount || 0));
  const [inView, setInView] = useState(initial);
  const unsupported = useSyncExternalStore(
    subscribeToNothing,
    lacksObserver,
    lacksObserverOnServer,
  );
  const answer = unsupported || inView;
  const watched = useRef<(Area & { stop: () => void }) | null>(null);
  /** What the last look said. `initial` is no look. */
  const seen = useRef(false);
  const entry = useRef<IntersectionObserverEntry | null>(null);
  const told = useRef(initial);
  const latest = useRef({ once, onInViewChange });

  // No dependency list: only a look after every render finds an element that came later.
  useEffect(() => {
    latest.current = { once, onInViewChange };
    // Asked again here: while a server-rendered page wakes up, unsupported is still false.
    if (lacksObserver() || (once && seen.current)) {
      watched.current?.stop();
      watched.current = null;
      return;
    }
    const now = watched.current;
    // Until its box is there an element isn't watched: against the window the answer would be wrong.
    const box = root?.current ?? null;
    const element = root && !box ? null : ref.current;
    if (
      now
        ? now.element === element &&
          now.root === box &&
          now.rootMargin === rootMargin &&
          now.amount === amount
        : !element
    ) {
      return;
    }
    now?.stop();
    const area = { element, root: box, rootMargin, amount };
    const stop = watch(area, (inView, from) => {
      seen.current = inView;
      entry.current = from;
      if (inView && latest.current.once) stop();
      setInView(inView);
    });
    watched.current = { ...area, stop };
  });

  useEffect(
    () => () => {
      watched.current?.stop();
      watched.current = null;
    },
    [],
  );

  useEffect(() => {
    if (told.current === answer) return;
    told.current = answer;
    latest.current.onInViewChange?.(answer, entry.current);
  }, [answer]);

  return answer;
}
