"use client";

import { useSyncExternalStore } from "react";

/** One answer for the whole page: a new object only when a number has changed. */
let size: { width: number; height: number } | undefined;
const listeners = new Set<() => void>();
let frame: number | undefined;

function measure(): typeof size {
  const { innerWidth: width, innerHeight: height } = window;
  if (size?.width !== width || size.height !== height) size = { width, height };
  return size;
}

function onResize(): void {
  frame ??= requestAnimationFrame(() => {
    frame = undefined;
    const before = size;
    if (measure() === before) return;
    // A copy, as one component may take another off the page.
    for (const listener of [...listeners]) listener();
  });
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) {
    window.addEventListener("resize", onResize);
    // It may have changed since the render, when nobody was listening. React compares after this.
    measure();
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener("resize", onResize);
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  };
}

// While somebody listens the last answer is right, and asking the window again would cost a layout.
const getSnapshot = () => (listeners.size > 0 ? size : measure());
const getServerSnapshot = () => undefined;

/**
 * The width and height of the window in CSS pixels, with its scrollbars: the numbers media queries
 * see. `undefined` on a server and while a server-rendered page wakes up. It renders at most once a
 * frame, and only when a number has changed.
 *
 * For a layout, CSS is better: a media query, or `100dvh` for the height of the screen.
 */
export function useWindowSize(): { width: number; height: number } | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
