"use client";

import {
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";

export interface UseResizeHandleOptions {
  /**
   * How the line runs. A `"vertical"` one stands between two columns and moves sideways. Default
   * `"vertical"`.
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /** The size of the pane, in px. */
  size: number;
  /** Default `0`. */
  min?: number | undefined;
  max: number;
  /**
   * Which side of the line the pane is on: `"start"` is before it (above a horizontal line), `"end"`
   * after it. Default `"start"`.
   */
  side?: "start" | "end" | undefined;
  /** Whether it folds: with Enter, and when dragged below half its smallest size. Default `false`. */
  collapsible?: boolean | undefined;
  /** Its size when folded. Default `0`. */
  collapsedSize?: number | undefined;
  /** How far an arrow key moves the line, in px. With Shift it is five times that. Default `10`. */
  step?: number | undefined;
  /** The id of the pane. */
  controls?: string | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /**
   * Called with every new size, once a frame while dragging. Without it, the hook writes the size to
   * the style of the pane named in `controls` while dragging, and nothing renders.
   */
  onResize?: ((size: number) => void) | undefined;
  /** Called with the size that a drag ends with, and with that of every key. */
  onResizeEnd?: ((size: number) => void) | undefined;
  /** Called on a double click. */
  onReset?: (() => void) | undefined;
  /** Called on a click that moves nothing. With `onReset` too, it waits 250ms for a second click. */
  onPress?: (() => void) | undefined;
}

export interface UseResizeHandleReturn {
  /** For the element that people drag. Give it a name, such as an `aria-label`, as well. */
  handleProps: HTMLAttributes<HTMLElement> & { "data-dragging"?: "" | undefined };
  /** Whether the line is being dragged. */
  dragging: boolean;
}

/** A hand is never quite still: a move of less than this is a click. */
const STILL = 3;

interface Drag {
  handle: HTMLElement;
  pointer: number;
  /** Where the pointer was, and how large the pane. */
  from: number;
  size: number;
  /** 1 when the pane grows towards the right or down. */
  sign: 1 | -1;
  at: number;
  now: number;
  moved: boolean;
  /** The size to go back to: `size`, or the one that was given since. */
  back: number;
  /** The pane, and the size in its style, when the hook writes that itself. */
  pane: HTMLElement | null;
  was: string;
}

const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

/**
 * Makes a line that people drag, or move with the arrow keys, to change the size of a pane: a window
 * splitter, as WAI-ARIA calls it. You keep the size and pass it in.
 */
export function useResizeHandle({
  orientation = "vertical",
  size,
  min = 0,
  max,
  side = "start",
  collapsible = false,
  collapsedSize = 0,
  step = 10,
  controls,
  disabled = false,
  onResize,
  onResizeEnd,
  onReset,
  onPress,
}: UseResizeHandleOptions): UseResizeHandleReturn {
  const [dragging, setDragging] = useState(false);
  const drag = useRef<Drag | null>(null);
  const frame = useRef(0);
  const click = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** The size to unfold to. */
  const open = useRef<number | undefined>(undefined);

  const vertical = orientation === "vertical";
  const dimension = vertical ? "width" : "height";
  const least = collapsible ? collapsedSize : min;
  const folded = collapsible && size <= collapsedSize;

  // A frame or a timer that comes after a render calls the functions of that render.
  const latest = useRef({ onResize, onPress });
  useEffect(() => {
    latest.current = { onResize, onPress };
    if (!folded) open.current = size;
    const held = drag.current;
    // A new size from outside, which React has just written to the pane.
    if (held && !onResize && size !== held.back) {
      held.back = size;
      held.was = held.pane?.style[dimension] ?? "";
    }
  });

  const clamp = (value: number) => Math.min(max, Math.max(min, value));

  /** Shows a size while dragging. */
  const show = (held: Drag, next: number) => {
    if (next === held.now) return;
    held.now = next;
    if (latest.current.onResize) {
      latest.current.onResize(next);
      return;
    }
    if (held.pane) held.pane.style[dimension] = `${next}px`;
    held.handle.setAttribute("aria-valuenow", String(Math.round(next)));
  };
  const sizeAt = (held: Drag) => {
    const next = held.size + held.sign * (held.at - held.from);
    if (collapsible && next < (min + collapsedSize) / 2) return collapsedSize;
    return clamp(next);
  };

  /** Ends the drag with the size it has, or with the one it began with. */
  const end = (keep: boolean) => {
    const held = drag.current;
    if (!held) return;
    drag.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    // Asked first: releasing a finger that is no longer there throws.
    if (held.handle.hasPointerCapture?.(held.pointer)) {
      held.handle.releasePointerCapture(held.pointer);
    }
    if (!held.moved) return;
    const last = keep ? sizeAt(held) : held.back;
    if (latest.current.onResize) show(held, last);
    else {
      // What was there before, so that React, which knows of nothing else, writes the new size itself.
      if (held.pane) held.pane.style[dimension] = held.was;
      held.handle.setAttribute("aria-valuenow", String(Math.round(held.back)));
    }
    setDragging(false);
    if (keep && last !== held.back) onResizeEnd?.(last);
  };

  const forgetClick = () => {
    clearTimeout(click.current);
    click.current = undefined;
  };

  const stop = useRef(() => {});
  useEffect(() => {
    stop.current = () => {
      end(false);
      forgetClick();
    };
    if (disabled) stop.current();
  });
  useEffect(() => () => stop.current(), []);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    // Left over when the line went away in the middle of a drag, and is back.
    end(false);
    const handle = event.currentTarget;
    const at = vertical ? event.clientX : event.clientY;
    const pane = !onResize && controls ? document.getElementById(controls) : null;
    handle.setPointerCapture?.(event.pointerId);
    drag.current = {
      handle,
      pointer: event.pointerId,
      from: at,
      at,
      size,
      now: size,
      back: size,
      sign: (side === "end") !== (vertical && isRtl(handle)) ? -1 : 1,
      moved: false,
      pane,
      was: pane?.style[dimension] ?? "",
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const held = drag.current;
    if (held?.pointer !== event.pointerId) return;
    held.at = vertical ? event.clientX : event.clientY;
    if (!held.moved) {
      if (Math.abs(held.at - held.from) < STILL) return;
      held.moved = true;
      // The click before it was no press of its own, and must not fold the pane under the hand.
      forgetClick();
      setDragging(true);
    }
    frame.current ||= requestAnimationFrame(() => {
      frame.current = 0;
      show(held, sizeAt(held));
    });
  };
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const held = drag.current;
    if (held?.pointer !== event.pointerId) return;
    if (held.moved) held.at = vertical ? event.clientX : event.clientY;
    end(true);
    if (held.moved) return;

    if (click.current !== undefined) {
      forgetClick();
      onReset?.();
    } else if (onReset) {
      // Without anybody waiting for the first click, the second may take as long as systems allow.
      const wait = onPress ? 250 : 500;
      click.current = setTimeout(() => {
        click.current = undefined;
        latest.current.onPress?.();
      }, wait);
    } else onPress?.();
  };
  const onPointerCancel = (event: PointerEvent<HTMLElement>) => {
    if (drag.current?.pointer === event.pointerId) end(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (drag.current) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      // It ends the drag, not the dialog around it.
      event.stopPropagation();
      end(false);
      return;
    }
    // Alt with an arrow is the browser's Back.
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const [less, more] = vertical ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
    let next: number;
    if (event.key === less || event.key === more) {
      const turned = (side === "end") !== (vertical && isRtl(event.currentTarget));
      const grows = (event.key === more) !== turned;
      const far = event.shiftKey ? step * 5 : step;
      if (folded) next = grows ? min : size;
      else next = clamp(size + (grows ? far : -far));
    } else if (event.key === "Home") next = min;
    else if (event.key === "End") next = max;
    else if (event.key === "Enter" && collapsible) {
      next = folded ? clamp(open.current ?? min) : collapsedSize;
    } else return;

    event.preventDefault();
    if (next === size) return;
    onResize?.(next);
    onResizeEnd?.(next);
  };

  return {
    dragging,
    handleProps: {
      role: "separator",
      "aria-orientation": orientation,
      "aria-valuenow": Math.round(size),
      "aria-valuemin": Math.round(least),
      "aria-valuemax": Math.round(max),
      "aria-controls": controls,
      "data-dragging": dragging ? "" : undefined,
      ...(disabled
        ? { "aria-disabled": true }
        : {
            tabIndex: 0,
            // Without touch-action a finger would scroll the page, and end the drag.
            style: {
              cursor: vertical ? "col-resize" : "row-resize",
              touchAction: "none",
              userSelect: "none",
              WebkitUserSelect: "none",
            },
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel,
            onLostPointerCapture: onPointerCancel,
            // A drag of the browser's own, of what is selected around the line, would end this one.
            onDragStart: (event) => event.preventDefault(),
            onKeyDown,
          }),
    },
  };
}
