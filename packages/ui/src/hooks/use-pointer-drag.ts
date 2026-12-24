"use client";

import { type HTMLAttributes, useEffect, useRef } from "react";
import { isApple } from "../lib/hotkey.js";

export interface PointerDragPoint {
  /**
   * From 0 at the side where reading starts to 1 at the other. Beyond the element it stays at its
   * edge.
   */
  x: number;
  /** From 0 at the top to 1 at the bottom. */
  y: number;
  /** `"mouse"`, `"touch"` or `"pen"`. */
  pointerType: string;
  /** How hard a pen or finger presses, from 0 to 1. A mouse says `0.5`. */
  pressure: number;
  /** The browser's own event. */
  event: PointerEvent;
}

export interface PointerDragEnd extends PointerDragPoint {
  /**
   * Whether it was broken off: by Escape, by the page that scrolled instead, or because the control
   * was disabled or went away. Put back the value from before the drag then.
   */
  canceled: boolean;
}

export interface UsePointerDragOptions {
  /** Called when the pointer goes down, before the first `onMove`. */
  onStart?: ((point: PointerDragPoint) => void) | undefined;
  /** Called where the pointer goes down, so that a click counts too, and wherever it moves to. */
  onMove: (point: PointerDragPoint) => void;
  /** Called once for every `onStart`. */
  onEnd?: ((end: PointerDragEnd) => void) | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The way the control goes. `x` and `y` are always both given. Default `"both"`. */
  axis?: "x" | "y" | "both" | undefined;
  /**
   * What a finger does. `"pan-other-axis"` leaves the page to it across the `axis`, `"claim"` keeps
   * every move for the control. Default `"pan-other-axis"`, which with both axes is a claim.
   */
  touch?: "claim" | "pan-other-axis" | undefined;
}

export type UsePointerDragReturn = Pick<
  HTMLAttributes<HTMLElement>,
  "onPointerDown" | "onMouseDown" | "style"
>;

/** Presses that an area further inside has taken. */
const taken = new WeakSet<Event>();

const fraction = (at: number, start: number, size: number) =>
  size > 0 ? Math.min(1, Math.max(0, (at - start) / size)) : 0;

/**
 * Follows a finger, pen or mouse over an element, as fractions of its size, until it is let go: also
 * outside the element and over a frame. It is only a pointer's half of a control: keys are yours.
 */
export function usePointerDrag(options: UsePointerDragOptions): UsePointerDragReturn {
  const { disabled = false, axis = "both", touch = "pan-other-axis" } = options;
  const latest = useRef(options);
  /** Breaks off the drag that is going on. */
  const cancel = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    latest.current = options;
    if (disabled) cancel.current?.();
  });
  useEffect(() => () => cancel.current?.(), []);

  if (disabled) return {};

  const start = (element: HTMLElement, down: PointerEvent) => {
    const view = element.ownerDocument.defaultView ?? window;
    const id = down.pointerId;
    const rtl = view.getComputedStyle(element).direction === "rtl";

    const pointAt = (event: PointerEvent): PointerDragPoint => {
      // Read each time: the page may have scrolled, and the element have grown or been pushed away.
      const box = element.getBoundingClientRect();
      const x = fraction(event.clientX, box.left, box.width);
      return {
        x: rtl ? 1 - x : x,
        y: fraction(event.clientY, box.top, box.height),
        pointerType: event.pointerType,
        pressure: event.pressure,
        event,
      };
    };
    let last = pointAt(down);

    const end = (canceled: boolean) => {
      cancel.current = undefined;
      for (const [type, listener] of listeners) view.removeEventListener(type, listener, true);
      element.removeAttribute("data-dragging");
      // Asked first: releasing a finger that is no longer there throws.
      if (element.hasPointerCapture?.(id)) element.releasePointerCapture(id);
      latest.current.onEnd?.({ ...last, canceled });
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== id) return;
      // The capture begins with the pointer's next event. No browser says that it is lost when the
      // element was taken out of the page before that.
      if (!element.isConnected) {
        end(true);
        return;
      }
      if (event.pointerType === "mouse" && !(event.buttons & 1)) {
        // Let go while another button is held, which is a move and no pointerup. Without a button in
        // the event, it was let go where nobody saw it.
        const seen = event.button === 0;
        if (seen) last = pointAt(event);
        end(!seen);
        return;
      }
      last = pointAt(event);
      latest.current.onMove(last);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== id) return;
      const there = element.isConnected;
      if (there) last = pointAt(event);
      end(!there);
    };
    const lose = (event: PointerEvent) => {
      if (event.pointerId !== id) return;
      // A finger is captured by what it touches first. When that loses it to the element, all is well.
      if (event.type === "lostpointercapture" && element.hasPointerCapture?.(id)) return;
      end(true);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      // It ends the drag, not the dialog around it.
      event.stopPropagation();
      end(true);
    };
    // A picture or a link that is dragged away, or the menu of a long press, would end the drag.
    const prevent = (event: Event) => event.preventDefault();

    // On the window, and only for as long as the drag: so it also ends when the element is gone.
    const listeners = [
      ["pointermove", move],
      ["pointerup", up],
      ["pointercancel", lose],
      // The same pointer again: it was let go where nobody saw it.
      ["pointerdown", lose],
      ["lostpointercapture", lose],
      ["keydown", key],
      ["dragstart", prevent],
      ["contextmenu", prevent],
    ] as [string, EventListener][];
    for (const [type, listener] of listeners) view.addEventListener(type, listener, true);

    cancel.current = () => end(true);
    element.setPointerCapture?.(id);
    element.setAttribute("data-dragging", "");
    latest.current.onStart?.(last);
    // Unless onStart ended it, by a render that disables the control.
    if (cancel.current !== undefined) latest.current.onMove(last);
  };

  const scrolls = { x: "pan-y pinch-zoom", y: "pan-x pinch-zoom", both: "none" };

  return {
    onPointerDown: (event) => {
      const down = event.nativeEvent;
      if (event.button !== 0 || taken.has(down)) return;
      // This opens the menu of the right button there.
      if (event.ctrlKey && isApple()) return;
      taken.add(down);
      if (cancel.current) return;
      start(event.currentTarget, down);
    },
    // Follows the pointerdown of a mouse, and the end of a tap. It would take the focus away from the
    // input that onStart gave it to, unless something in here takes the focus by itself.
    onMouseDown: (event) => {
      const area = event.currentTarget;
      const { activeElement } = area.getRootNode() as Document | ShadowRoot;
      if (!activeElement || !area.contains(activeElement)) return;
      for (let at = event.target as Element | null; at; at = at.parentElement) {
        if ((at as HTMLElement).tabIndex >= 0) return;
        if (at === area) break;
      }
      event.preventDefault();
    },
    style: {
      touchAction: touch === "claim" ? "none" : scrolls[axis],
      userSelect: "none",
      WebkitUserSelect: "none",
      WebkitTouchCallout: "none",
    },
  };
}
