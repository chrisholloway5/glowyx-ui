"use client";

import { type RefCallback, useCallback, useRef } from "react";
import { isEditable } from "../lib/hotkey.js";
import { useStore } from "../lib/use-store.js";

export interface UseKeyboardInsetOptions {
  /** `false` stops looking, and takes the variable off the element. Default `true`. */
  enabled?: boolean | undefined;
}

export interface KeyboardInset {
  /** Goes on the element that should stay in view. It is the same function until `enabled` changes. */
  ref: RefCallback<HTMLElement>;
  /** Whether the keyboard is open, also where the browser makes the page shorter for it. */
  open: boolean;
  /** How many pixels of the window's lower end the keyboard covers now. A call causes no render. */
  inset: () => number;
}

const VARIABLE = "--glowyx-keyboard-inset";

/** With no more than this gone, in px, it is the browser's bars, or the one a hardware keyboard brings. */
const BARS = 80;

/** What every element and component on the page shares: one pair of listeners, one look per frame. */
const readers = new Set<() => void>();
let covered = 0;
let isOpen = false;
let frame: number | undefined;
/** The tallest the window was at this width, for browsers that make the page shorter. */
let tallest = 0;
let width = 0;

/**
 * How much the window is taller than what is seen of it. Somebody who zooms in sees less too. Below 1
 * the scale is the browser's own, to fit in a page that is too wide.
 */
function hidden(): number {
  const view = typeof window === "undefined" ? null : window.visualViewport;
  if (!view || view.scale > 1.01) return 0;
  const gone = window.innerHeight - view.height;
  return gone > BARS ? gone : 0;
}

/** iOS also pushes the page up, and what has moved out above isn't covered below. */
function readInset(): number {
  const gone = hidden();
  return gone && Math.max(0, Math.round(gone - Math.max(0, window.visualViewport?.offsetTop ?? 0)));
}

/** Whether the page itself got shorter: on a touch screen, while somebody types, by a quarter. */
function isShortened(): boolean {
  const { innerWidth, innerHeight } = window;
  if (innerWidth !== width) tallest = 0;
  width = innerWidth;
  tallest = Math.max(tallest, innerHeight);
  return (
    innerHeight < tallest * 0.75 &&
    isEditable(document.activeElement) &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

function look(): void {
  frame = undefined;
  const nextCovered = readInset();
  // Asked each time, as it also keeps the tallest height.
  const shortened = isShortened();
  const nextOpen = hidden() > 0 || shortened;
  if (nextCovered === covered && nextOpen === isOpen) return;
  covered = nextCovered;
  isOpen = nextOpen;
  // A copy, as one component may take another off the page.
  for (const reader of [...readers]) reader();
}

// The browser sends these in bursts. A frame asked for here still belongs to the same picture.
function onChange(): void {
  frame ??= requestAnimationFrame(look);
}

function follow(reader: () => void): () => void {
  const view = window.visualViewport;
  if (!view) return () => {};
  if (readers.size === 0) {
    view.addEventListener("resize", onChange);
    view.addEventListener("scroll", onChange);
    // The keyboard may be open already.
    look();
  }
  readers.add(reader);
  return () => {
    readers.delete(reader);
    if (readers.size > 0) return;
    view.removeEventListener("resize", onChange);
    view.removeEventListener("scroll", onChange);
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    covered = 0;
    isOpen = false;
    tallest = 0;
  };
}

const followNothing = () => () => {};
const readOpen = () => isOpen;
const no = () => false;
const none = () => 0;

/**
 * Says how much of the window a phone's keyboard covers, in `--glowyx-keyboard-inset` on the element
 * with `ref`: `bottom: var(--glowyx-keyboard-inset, 0px)` keeps a bar that is fixed to the bottom of
 * the window above the keyboard. Typing and scrolling cause no renders; only `open` does.
 */
export function useKeyboardInset(options: UseKeyboardInsetOptions = {}): KeyboardInset {
  const { enabled = true } = options;
  // From a store, so that React draws it in the same frame as the variable.
  const open = useStore(enabled ? follow : followNothing, enabled ? readOpen : no, no);

  const release = useRef<(() => void) | null>(null);
  const ref = useCallback(
    (element: HTMLElement | null) => {
      release.current?.();
      release.current = null;
      if (!element || !enabled) return;
      const write = () => element.style.setProperty(VARIABLE, `${covered}px`);
      const stop = follow(write);
      write();
      release.current = () => {
        stop();
        element.style.removeProperty(VARIABLE);
      };
    },
    [enabled],
  );

  return { ref, open, inset: enabled ? readInset : none };
}
