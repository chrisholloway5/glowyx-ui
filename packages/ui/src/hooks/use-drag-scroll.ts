"use client";

import { type RefObject, useCallback, useRef, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useDragGesture } from "./use-drag-gesture.js";
import { useMotionScope } from "./use-motion-scope.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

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

/** How long a glide takes to lose two thirds of its speed, in ms. It is how far a throw goes, too. */
const GLIDE = 320;
/** A throw that leads no further than this, in px, is none: the box was let go. */
const THROW = 20;
/** Of a wheel, half a notch: less was no more than a touch. */
const NOTCH = 50;
/** After so long without the wheel, in ms, the box goes on to its stop. */
const REST = 150;

/** Moves a box along with the pointer, and on from there. */
function createMover(box: HTMLElement, glides: () => boolean) {
  const { style } = box;
  let from = { left: 0, top: 0 };
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** How far the wheel has gone since the box was at rest. */
  let rolled = 0;
  /** What the style says of the stops, while there are none so that nothing holds the box back. */
  let stops: string | undefined;

  // Whatever `scroll-behavior` says.
  const jump = (left: number, top: number) => box.scrollTo({ left, top, behavior: "instant" });
  const jumpBy = (left: number, top: number) => box.scrollBy({ left, top, behavior: "instant" });
  const place = () => ({ left: box.scrollLeft, top: box.scrollTop });

  function hold() {
    stops ??= style.scrollSnapType;
    style.scrollSnapType = "none";
  }
  function letGo() {
    if (stops !== undefined) style.scrollSnapType = stops;
    stops = undefined;
    rolled = 0;
  }
  /** Ends a glide where it is. The stops stay away. */
  function still() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  }

  /**
   * Glides to where so much more leads, and to the stop there if the box has stops: without any more to
   * the nearest, else to none that lies behind. `ahead`: so far of it the box has gone already.
   */
  function glide(dx: number, dy: number, ahead = 0) {
    const at = place();
    const left = at.left - ahead;
    // The browser knows the stops and the ends, so it is asked: there and back before anything is painted.
    letGo();
    jump(left, at.top);
    // The nearest may lie ahead, and be one that nothing is to pass: that is seen only from the one before.
    const back = (by: number, gap: number) => (by * gap > 0 ? -Math.sign(by) : 0);
    jumpBy(back(dx, box.scrollLeft - left), back(dy, box.scrollTop - at.top));
    jumpBy(dx && left + dx - box.scrollLeft, dy && at.top + dy - box.scrollTop);
    if (!glides()) return;
    const to = place();
    hold();
    jump(at.left, at.top);

    const began = performance.now();
    const draw = (now: number) => {
      const rest = Math.exp(-Math.max(0, now - began) / GLIDE);
      const x = (to.left - at.left) * rest;
      const y = (to.top - at.top) * rest;
      if (Math.hypot(x, y) < 0.5) {
        jump(to.left, to.top);
        letGo();
        return;
      }
      jump(to.left - x, to.top - y);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
  }

  /** How far a throw at so many pixels a second goes. */
  const far = (speed: number) => {
    const by = (-speed * GLIDE) / 1000;
    return Math.abs(by) < THROW || !glides() ? 0 : by;
  };

  return {
    grab() {
      still();
      hold();
      from = place();
    },
    move(dx: number, dy: number) {
      if (stops !== undefined) jump(from.left - dx, from.top - dy);
    },
    release: (vx: number, vy: number) => glide(far(vx), far(vy)),
    /** Moves it by a turn of a wheel. `false` at its end. */
    roll(by: number): boolean {
      still();
      // With stops each turn alone would lead to the next one.
      const hasStops = stops !== undefined || getComputedStyle(box).scrollSnapType !== "none";
      if (hasStops) hold();
      rolled += by;
      const { scrollLeft } = box;
      jumpBy(by, 0);
      if (hasStops) {
        const way = Math.abs(rolled) < NOTCH ? 0 : Math.sign(rolled);
        timer = setTimeout(() => glide(way, 0, way), REST);
      }
      return box.scrollLeft !== scrollLeft;
    },
    stop() {
      still();
      letGo();
    },
    isGliding: () => stops !== undefined && !box.hasAttribute("data-dragging"),
  };
}

/** Whether a wheel goes up or down alone. Ctrl makes the page larger, and with Shift it goes sideways by itself. */
const isUpright = ({ deltaX, deltaY, ctrlKey, shiftKey }: WheelEvent) =>
  deltaY !== 0 && !deltaX && !ctrlKey && !shiftKey;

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
  const mover = useRef<ReturnType<typeof createMover> | null>(null);
  const reduced = useReducedMotion();
  const scope = useMotionScope();
  const glides = useStableCallback(() => glide && !reduced && !scope?.paused);

  useDragGesture(ref, {
    axis,
    touch: "scroll",
    disabled: !enabled,
    onStart() {
      setDragging(true);
      mover.current?.grab();
    },
    onMove: ({ dx, dy }) => mover.current?.move(axis === "y" ? 0 : dx, axis === "x" ? 0 : dy),
    onEnd({ dx, dy, vx, vy, canceled }) {
      setDragging(false);
      mover.current?.move(axis === "y" ? 0 : dx, axis === "x" ? 0 : dy);
      if (canceled) mover.current?.stop();
      else mover.current?.release(axis === "y" ? 0 : vx, axis === "x" ? 0 : vy);
    },
  });

  const attach = useCallback(
    (box: HTMLElement) => {
      if (!enabled) return undefined;
      const moves = createMover(box, glides);
      mover.current = moves;
      const heard = new AbortController();
      const { signal } = heard;

      const press = (event: PointerEvent) => {
        if (!moves.isGliding()) return;
        // A finger scrolls on by itself from here.
        if (event.pointerType !== "mouse") {
          moves.stop();
          return;
        }
        // Held still. Let go without a drag, it goes on to its stop.
        moves.grab();
        const up = () => {
          if (moves.isGliding()) moves.release(0, 0);
        };
        window.addEventListener("pointerup", up, { capture: true, once: true, signal });
      };
      box.addEventListener("pointerdown", press, { capture: true, signal });
      const stop = (event: WheelEvent | KeyboardEvent) => {
        // A turn of the wheel that moves the box itself takes a glide over.
        const isMine = wheel && "deltaY" in event && isUpright(event);
        if (moves.isGliding() && !isMine) moves.stop();
      };
      box.addEventListener("keydown", stop, { capture: true, signal });
      box.addEventListener("wheel", stop, { capture: true, passive: true, signal });

      const roll = (event: WheelEvent) => {
        if (!isUpright(event) || event.defaultPrevented || isTaken(event, box)) return;
        if (box.hasAttribute("data-dragging")) return;
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.clientWidth : 1;
        const sign = getComputedStyle(box).direction === "rtl" ? -1 : 1;
        // At its end the page scrolls on.
        if (moves.roll(sign * event.deltaY * unit)) event.preventDefault();
      };
      if (wheel) box.addEventListener("wheel", roll, { passive: false, signal });

      return () => {
        heard.abort();
        moves.stop();
        mover.current = null;
      };
    },
    [glides, wheel, enabled],
  );
  useAttach(ref, attach);

  return dragging;
}
