"use client";

import { useEffect, useRef, useState } from "react";

export interface UseSteadyPendingOptions {
  /** How long `pending` has to last before the answer turns `true`, in milliseconds. Default `200`. */
  delay?: number | undefined;
  /** How long the answer stays `true` at least, in milliseconds. Default `400`. */
  minimum?: number | undefined;
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

const time = (value: number | undefined, fallback: number) =>
  value !== undefined && Number.isFinite(value) && value >= 0 ? Math.min(value, LONGEST) : fallback;

/**
 * A loading flag that doesn't flicker: `true` once `pending` has lasted `delay`, and from then on for
 * at least `minimum`. Show the spinner by it, and tie `aria-busy` to `pending` itself.
 */
export function useSteadyPending(pending: boolean, options: UseSteadyPendingOptions = {}): boolean {
  const delay = time(options.delay, 200);
  const minimum = time(options.minimum, 400);
  const [visible, setVisible] = useState(pending && delay === 0);
  const [before, setBefore] = useState(pending);

  // Without a wait the answer changes in the same render: an effect would leave a frame in between.
  if (before !== pending) {
    setBefore(pending);
    if (pending ? delay === 0 : minimum === 0) setVisible(pending);
  }

  const times = useRef({ delay, minimum });
  const shownAt = useRef(0);

  // In a ref, so that a new number doesn't start a wait again that has begun.
  useEffect(() => {
    times.current = { delay, minimum };
  }, [delay, minimum]);

  useEffect(() => {
    if (visible) shownAt.current = performance.now();
  }, [visible]);

  useEffect(() => {
    if (pending === visible) return;
    const wait = pending
      ? times.current.delay
      : times.current.minimum - (performance.now() - shownAt.current);
    const timer = setTimeout(() => setVisible(pending), Math.max(0, wait));
    return () => clearTimeout(timer);
  }, [pending, visible]);

  return visible;
}
