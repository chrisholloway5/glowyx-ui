"use client";

import { type RefObject, useCallback, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useDragGesture } from "./use-drag-gesture.js";
import { useMotionScope } from "./use-motion-scope.js";
import { useReducedMotion } from "./use-reduced-motion.js";

export interface UseDragScrollOptions {
  /** Which way it is dragged. Default `"x"`. */
  axis?: "x" | "y" | "both" | undefined;
  /** Whether it glides on when it is let go in the middle of a move. Default `true`. */
  glide?: boolean | undefined;
  /** Whether an upright wheel moves it sideways too, until its end. Default `false`. */
  wheel?: boolean | undefined;
  /** `false` leaves the box alone. Default `true`. */
  enabled?: boolean | undefined;
}

/** What would hold the box back while we move it. */
const HELD = { "scroll-snap-type": "none", "scroll-behavior": "auto" };
/** How long a glide takes to lose two thirds of its speed, in ms. It is how far a throw goes, too. */
const GLIDE = 320;

const jump = (box: Element, left: number, top: number) =>
  box.scrollTo({ left, top, behavior: "instant" });

/** Moves a box along with the pointer, and on from there. */
function createMover() {
  let box: HTMLElement | null = null;
  let from = { left: 0, top: 0 };
  let frame = 0;
  /** The styles of the box from before, while ours are in their place. */
  let before: Map<string, string> | undefined;

  function hold() {
    if (!box || before) return;
    before = new Map();
    for (const [name, value] of Object.entries(HELD)) {
      before.set(name, box.style.getPropertyValue(name));
      box.style.setProperty(name, value);
    }
  }
  function letGo() {
    if (box) for (const [name, value] of before ?? []) box.style.setProperty(name, value);
    before = undefined;
  }
  const still = () => cancelAnimationFrame(frame);

  return {
    attach(element: HTMLElement) {
      box = element;
      return () => {
        still();
        letGo();
        box = null;
      };
    },
    grab() {
      if (!box) return;
      still();
      hold();
      from = { left: box.scrollLeft, top: box.scrollTop };
    },
    move(dx: number, dy: number) {
      if (box) jump(box, from.left - dx, from.top - dy);
    },
    /** Glides to where a throw of so many pixels a second leads, and to the stop there if it has stops. */
    release(vx: number, vy: number) {
      const element = box;
      if (!element) return;
      const { scrollLeft: left, scrollTop: top } = element;
      // The browser knows the ends and the stops, so it is asked: there and back before anything is painted.
      letGo();
      jump(element, left - (vx * GLIDE) / 1000, top - (vy * GLIDE) / 1000);
      const to = { left: element.scrollLeft, top: element.scrollTop };
      hold();
      jump(element, left, top);

      const began = performance.now();
      const draw = (now: number) => {
        const rest = Math.exp(-Math.max(0, now - began) / GLIDE);
        const x = (to.left - left) * rest;
        const y = (to.top - top) * rest;
        if (Math.hypot(x, y) < 0.5) {
          jump(element, to.left, to.top);
          letGo();
          return;
        }
        jump(element, to.left - x, to.top - y);
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    },
    /** Ends a glide where it is. */
    stop() {
      still();
      letGo();
    },
    isGliding: () => before !== undefined,
  };
}

/** Whether something between the target and the box takes this wheel for itself, such as a column. */
function isTaken(event: WheelEvent, box: Element): boolean {
  let inner = event.target as Element | null;
  for (; inner && inner !== box; inner = inner.parentElement) {
    const room = inner.scrollHeight - inner.clientHeight;
    const left = event.deltaY > 0 ? room - inner.scrollTop : inner.scrollTop;
    if (left > 1 && /auto|scroll/.test(getComputedStyle(inner).overflowY)) return true;
  }
  return false;
}

/**
 * Lets people with a mouse drag a box that scrolls, such as a row of cards, a board or a wide table, as
 * a finger does. It says whether it is being dragged. Links and buttons inside keep their click.
 *
 * It is a shortcut for the mouse alone: fingers, pens, the keys and the scrollbar work as ever.
 */
export function useDragScroll(
  ref: RefObject<HTMLElement | null>,
  { axis = "x", glide = true, wheel = false, enabled = true }: UseDragScrollOptions = {},
): boolean {
  const [dragging, setDragging] = useState(false);
  const [mover] = useState(createMover);
  const reduced = useReducedMotion();
  const scope = useMotionScope();
  const glides = glide && !reduced && !scope?.paused;

  useDragGesture(ref, {
    axis,
    touch: "scroll",
    disabled: !enabled,
    onStart() {
      setDragging(true);
      mover.grab();
    },
    onMove: ({ dx, dy }) => mover.move(axis === "y" ? 0 : dx, axis === "x" ? 0 : dy),
    onEnd({ dx, dy, vx, vy, canceled }) {
      setDragging(false);
      mover.move(axis === "y" ? 0 : dx, axis === "x" ? 0 : dy);
      if (canceled || !glides) mover.stop();
      else mover.release(axis === "y" ? 0 : vx, axis === "x" ? 0 : vy);
    },
  });

  const attach = useCallback(
    (box: HTMLElement) => {
      const detach = mover.attach(box);
      if (!enabled) return detach;
      const heard = new AbortController();
      const { signal } = heard;

      const press = (event: PointerEvent) => {
        if (!mover.isGliding()) return;
        // A finger scrolls on by itself from here.
        if (event.pointerType !== "mouse") {
          mover.stop();
          return;
        }
        // Held still. Let go without a drag, it goes on to its stop.
        mover.grab();
        const up = () => {
          if (!box.hasAttribute("data-dragging")) mover.release(0, 0);
        };
        window.addEventListener("pointerup", up, { capture: true, once: true, signal });
      };
      const stop = () => {
        if (mover.isGliding()) mover.stop();
      };
      box.addEventListener("pointerdown", press, { capture: true, signal });
      box.addEventListener("keydown", stop, { capture: true, signal });
      box.addEventListener("wheel", stop, { capture: true, passive: true, signal });

      const roll = (event: WheelEvent) => {
        // With Ctrl it makes the page larger, and with Shift the browser scrolls sideways itself.
        if (event.deltaX || !event.deltaY || event.ctrlKey || event.shiftKey) return;
        if (event.defaultPrevented || isTaken(event, box)) return;
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.clientWidth : 1;
        const sign = getComputedStyle(box).direction === "rtl" ? -1 : 1;
        const { scrollLeft } = box;
        box.scrollBy({ left: sign * event.deltaY * unit, behavior: "instant" });
        // At its end the page scrolls on.
        if (box.scrollLeft !== scrollLeft) event.preventDefault();
      };
      if (wheel) box.addEventListener("wheel", roll, { passive: false, signal });

      return () => {
        heard.abort();
        detach();
      };
    },
    [mover, wheel, enabled],
  );
  useAttach(ref, attach);

  return dragging;
}
