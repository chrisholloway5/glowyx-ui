"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { isApple } from "../lib/hotkey.js";
import { useAttach } from "./use-attach.js";

export interface DragGestureFrame {
  /**
   * How far the pointer has gone since the drag began, in px: to the right and down, in every reading
   * direction. The way up to the `threshold` isn't in it, so nothing jumps at the start.
   */
  dx: number;
  dy: number;
  /** How fast it goes, in px a second, over the last 80 ms. 0 after a rest. */
  vx: number;
  vy: number;
  /**
   * Whether it was broken off: by the browser, which took the finger for scrolling, by Escape, or
   * because it was disabled. Put things back where they were then. Only ever `true` in `onEnd`.
   */
  canceled: boolean;
}

export interface UseDragGestureOptions {
  /** The way it goes. A finger that goes across it scrolls the page. Default `"x"`. */
  axis?: "x" | "y" | "both" | undefined;
  /**
   * What a finger or a pen does: `"drag"` as a mouse does, or `"scroll"` as if this weren't here, for an
   * element that scrolls: a mouse keeps its scrollbar then, too. Default `"drag"`.
   */
  touch?: "drag" | "scroll" | undefined;
  /** How far a press has to move to become a drag, in px. Less is a click. Default `6`. */
  threshold?: number | undefined;
  /** Leaves the element to clicks and to scrolling. A drag that is going on is broken off. Default `false`. */
  disabled?: boolean | undefined;
  /** Called when a press becomes a drag, before the first `onMove`. */
  onStart?: (() => void) | undefined;
  /** Called at most once for each frame the screen draws. */
  onMove: (frame: DragGestureFrame) => void;
  /** Called once for every `onStart`, with the last place and speed. Not after unmounting. */
  onEnd: (frame: DragGestureFrame) => void;
}

interface Sample {
  x: number;
  y: number;
  at: number;
}

/** Over how many ms the speed is taken. */
const recent = 80;
/** For how many ms after a drag a click still belongs to it. A tap's comes a task after the finger. */
const late = 50;
/** Where a press marks text or moves a value of its own. */
const fields = "input,textarea,select,[contenteditable]:not([contenteditable=false])";
/** What a finger may still do. Two fingers always make the page larger. */
const scrolling = { x: "pan-y ", y: "pan-x ", both: "" };

/** Whether a press is on the scrollbar of a box, which the browser drags, or on its border. */
const isOnScrollbar = (element: HTMLElement, { target, offsetX, offsetY }: PointerEvent) =>
  target === element &&
  // What stands in a line of text has no size of this kind, and no scrollbar.
  element.clientWidth > 0 &&
  (offsetX < 0 || offsetX >= element.clientWidth || offsetY >= element.clientHeight);

/**
 * Follows a drag by mouse, pen or finger: a swipe, a throw, a pull. It tells a drag from a click and
 * from scrolling, and knows how fast it was let go. It never renders, and the element has
 * `data-dragging` while it is dragged.
 *
 * Not everybody can drag, so there always has to be another way, such as a button (WCAG 2.5.7). For a
 * place inside an area, as in a slider, take `usePointerDrag`.
 */
export function useDragGesture(
  ref: RefObject<HTMLElement | null>,
  options: UseDragGestureOptions,
): void {
  const { axis = "x", touch = "drag", disabled = false } = options;
  const latest = useRef(options);
  /** Whether the component has gone, and nobody wants to hear of the drag any more. */
  const gone = useRef(false);

  useEffect(() => {
    latest.current = options;
  });
  // Before useAttach, because effects are cleaned up in the order they stand in.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);

  const attach = useCallback(
    (element: HTMLElement) => {
      if (disabled) return undefined;
      const view = element.ownerDocument.defaultView ?? window;
      const { style } = element;
      const page = element.ownerDocument.documentElement.style;
      /**
       * Breaks off the drag that is going on. `forgets` is for a press whose end is of no interest,
       * else its click still has to be taken away.
       */
      let stop: ((forgets: boolean) => void) | undefined;
      let forget = () => {};

      const begin = (down: PointerEvent) => {
        const id = down.pointerId;
        const isFinger = down.pointerType === "touch";
        const path = down.composedPath();
        const inside = path.slice(0, path.indexOf(element));
        const samples: Sample[] = [{ x: down.clientX, y: down.clientY, at: down.timeStamp }];
        let state: "pressed" | "dragging" | "over" = "pressed";
        let from = { x: down.clientX, y: down.clientY };
        let frame = 0;
        let marking = "";

        const note = (event: PointerEvent) => {
          samples.push({ x: event.clientX, y: event.clientY, at: event.timeStamp });
          while (samples.length > 2 && (samples[1] as Sample).at <= event.timeStamp - recent) {
            samples.shift();
          }
        };
        const read = (canceled = false): DragGestureFrame => {
          const now = samples.at(-1) as Sample;
          const [first, next = now] = samples as [Sample, Sample?];
          // Where it was 80 ms ago, between two events when need be: a page that was busy hears of
          // few, and would take a throw for a rest.
          const share = Math.max(0, now.at - recent - first.at) / (next.at - first.at || 1);
          // Never over less than a frame, in which a jump of 1 px is a speed.
          const time = Math.max(16, Math.min(recent, now.at - first.at)) / 1000;
          return {
            dx: now.x - from.x,
            dy: now.y - from.y,
            vx: (now.x - first.x - (next.x - first.x) * share) / time,
            vy: (now.y - first.y - (next.y - first.y) * share) / time,
            canceled,
          };
        };

        // On the window, and only for as long as the press.
        const held = new AbortController();
        const whileDown = { capture: true, signal: held.signal };
        const leave = () => {
          held.abort();
          stop = undefined;
        };
        /** The drag is over for the caller. The button of the mouse may still be down. */
        const finish = (canceled: boolean) => {
          state = "over";
          view.cancelAnimationFrame(frame);
          if (!isFinger) page.webkitUserSelect = marking;
          element.removeAttribute("data-dragging");
          // Asked first: releasing a finger that is no longer there throws.
          if (element.hasPointerCapture?.(id)) element.releasePointerCapture(id);
          if (!gone.current) latest.current.onEnd(read(canceled));
        };
        const start = (x: number, y: number) => {
          // From where the threshold was crossed, and not from this event, which may be far beyond it.
          from = { x: from.x + (axis === "y" ? 0 : x), y: from.y + (axis === "x" ? 0 : y) };
          state = "dragging";
          // Only now, or a button inside would never get its click.
          element.setPointerCapture?.(id);
          element.setAttribute("data-dragging", "");
          if (isFinger) return;
          // The press has begun to mark text, and a mouse would go on with that, in Safari over the
          // rest of the page too. Safari has no other name for it, and all browsers know this one.
          marking = page.webkitUserSelect;
          page.webkitUserSelect = "none";
          element.ownerDocument.getSelection()?.removeAllRanges();
        };

        const move = (event: PointerEvent) => {
          if (event.pointerId !== id) return;
          if (event.pointerType === "mouse" && !(event.buttons & 1)) {
            // Let go where nobody saw it, or while another button is held, which is no pointerup.
            end(event.button !== 0);
            return;
          }
          note(event);
          if (state === "pressed") {
            const { threshold = 6 } = latest.current;
            const dx = event.clientX - from.x;
            const dy = event.clientY - from.y;
            const [along, across] =
              axis === "both"
                ? [Math.hypot(dx, dy), 0]
                : axis === "x"
                  ? [Math.abs(dx), Math.abs(dy)]
                  : [Math.abs(dy), Math.abs(dx)];
            if (Math.max(along, across) <= threshold) return;
            // Across the axis, or something further in follows this pointer itself.
            if (across > along || down.defaultPrevented || inside.some(isDragged)) {
              leave();
              return;
            }
            start((dx / along) * threshold, (dy / along) * threshold);
            latest.current.onStart?.();
          }
          // Asked again: onStart may have disabled it.
          if (state !== "dragging") return;
          frame ||= view.requestAnimationFrame(() => {
            frame = 0;
            latest.current.onMove(read());
          });
        };
        /** Something inside that follows the same pointer: a slider, or a gesture along the other axis. */
        const isDragged = (inner: EventTarget) =>
          inner instanceof view.Element &&
          (inner.hasAttribute("data-dragging") ||
            // A finger is captured by whatever it touches first.
            (down.pointerType === "mouse" && inner.hasPointerCapture?.(id)));

        const end = (canceled: boolean) => {
          const dragged = state !== "pressed";
          leave();
          if (state === "dragging") finish(canceled);
          // The click of this release would open the link it was let go over.
          if (dragged) swallow();
        };
        const up = (event: PointerEvent) => {
          const { type } = event;
          if (event.pointerId !== id) return;
          if (type === "pointerup") {
            note(event);
            end(false);
            return;
          }
          // What the finger touched first loses it to the element: all is well.
          const passed = state !== "dragging" || element.hasPointerCapture?.(id);
          if (type === "pointercancel" || !passed) stop?.(true);
        };
        const key = (event: KeyboardEvent) => {
          if (event.key !== "Escape" || event.isComposing || state !== "dragging") return;
          event.preventDefault();
          // It ends the drag, not the dialog around it.
          event.stopPropagation();
          finish(true);
        };
        view.addEventListener("pointermove", move, whileDown);
        view.addEventListener("keydown", key, whileDown);
        for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
          view.addEventListener(type, up, whileDown);
        }
        // The browser would drag a picture or a link away itself, and end this drag.
        view.addEventListener("dragstart", (event) => event.preventDefault(), whileDown);

        stop = (forgets) => {
          if (forgets || state === "pressed") leave();
          if (state === "dragging") finish(true);
        };
      };

      /** Takes away the next click. Not one from a key or from code, which has no count. */
      const swallow = () => {
        forget();
        const take = (event: MouseEvent) => {
          if (!event.detail) return;
          event.preventDefault();
          event.stopPropagation();
          forget();
        };
        const timer = setTimeout(() => forget(), late);
        view.addEventListener("click", take, true);
        forget = () => {
          clearTimeout(timer);
          view.removeEventListener("click", take, true);
        };
      };

      const press = (event: PointerEvent) => {
        // A new press has a click of its own.
        forget();
        if (event.button !== 0 || !event.isPrimary) return;
        if (touch === "scroll" && (event.pointerType !== "mouse" || isOnScrollbar(element, event)))
          return;
        // This opens the menu of the right button there.
        if (event.ctrlKey && isApple()) return;
        const field = (event.composedPath()[0] as Element).closest?.(fields);
        if (field && element.contains(field)) return;
        // One that is still here was let go where nobody saw it.
        stop?.(true);
        begin(event);
      };

      const before = style.touchAction;
      if (touch === "drag") style.touchAction = `${scrolling[axis]}pinch-zoom`;
      element.addEventListener("pointerdown", press);
      return () => {
        element.removeEventListener("pointerdown", press);
        style.touchAction = before;
        stop?.(gone.current);
        if (gone.current) forget();
      };
    },
    [axis, touch, disabled],
  );
  useAttach(ref, attach);
}
