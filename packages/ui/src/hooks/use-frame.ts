"use client";

import { useEffect, useRef } from "react";

/** The longest step a frame may report, in seconds. A slow frame or a pause never makes an effect jump. */
const LONGEST = 0.05;

/** Calls `callback` with the seconds since the last frame, once per frame, while `running`. */
export function useFrame(callback: (delta: number) => void, running: boolean): void {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });

  useEffect(() => {
    if (!running) return;
    let last: number | undefined;
    const tick = (now: number) => {
      // Asked for first, so that a callback that unmounts the component cancels it.
      frame = requestAnimationFrame(tick);
      const before = last;
      last = now;
      if (before !== undefined) {
        latest.current(Math.min(LONGEST, Math.max(0, (now - before) / 1000)));
      }
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);
}
