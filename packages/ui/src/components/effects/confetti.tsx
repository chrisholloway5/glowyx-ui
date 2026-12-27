"use client";

import { useEffect, useRef } from "react";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type ConfettiOptions, fireConfetti } from "../../lib/fire-confetti.js";

export interface ConfettiProps extends ConfettiOptions {
  /**
   * Fires when it changes to another value that isn't empty: the number of an order, a count, `true`. Never
   * for the value that it begins with.
   */
  fire?: string | number | boolean | null | undefined;
  /**
   * Fires for the value that it begins with too, and without `fire` as soon as it is there: for a page that
   * is all about the good news. Default `false`.
   */
  onMount?: boolean | undefined;
  /** Called when the last piece is gone, and at once where nothing flies. Not after it is taken away. */
  onDone?: (() => void) | undefined;
}

/**
 * Throws confetti when a value changes. It draws nothing where it stands, and a shower ends in peace when
 * the app has moved on to another page.
 */
export function Confetti(props: ConfettiProps) {
  const { fire, onMount = false, onDone, ...options } = props;
  // `fire={order?.id}` waits for the order, and isn't the same as no `fire`.
  const startsWith = onMount && (!("fire" in props) || Boolean(fire));
  const last = useRef<{ value: ConfettiProps["fire"] } | null>(null);
  const isThere = useRef(false);
  // The newest one: seconds pass between the shot and its end.
  const done = useStableCallback(onDone);
  const shoot = useStableCallback(() => {
    void fireConfetti(options).then(() => {
      if (isThere.current) done();
    });
  });

  useEffect(() => {
    isThere.current = true;
    return () => {
      isThere.current = false;
    };
  }, []);

  useEffect(() => {
    const before = last.current;
    last.current = { value: fire };
    if (before ? fire && !Object.is(before.value, fire) : startsWith) shoot();
  }, [fire, startsWith, shoot]);

  return null;
}
