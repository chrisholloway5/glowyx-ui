"use client";

import { type PointerEvent as ReactPointerEvent, type RefObject, useEffect, useRef } from "react";
import { isApple } from "../lib/hotkey.js";
import { findScroller } from "../lib/scroll-range.js";
import { useStableCallback } from "./use-stable-callback.js";

/** Where the pointer is, in px of the window, and how far it has come from where it went down. */
export interface TreeDragPoint {
  x: number;
  y: number;
  byX: number;
  byY: number;
}

interface TreeDragOptions {
  disabled: boolean;
  onStart: (id: string) => void;
  /** Also called when the page has scrolled under a pointer that stands still. */
  onMove: (id: string, point: TreeDragPoint) => void;
  /** Called once for each `onStart`. Not a drop when it was broken off. */
  onEnd: (id: string, dropped: boolean) => void;
}

/** How far a mouse goes, and a finger may wander, in px, before it means something. */
const FAR = 5;
const WANDER = 10;
/** How long a finger rests on a row before it takes hold of it, in ms. */
const REST = 250;
/** So near to an edge, in px, a box scrolls, and by so much in a frame at the most. */
const EDGE = 48;
const FASTEST = 16;

/** What people type or choose in. A press there is meant for it. */
const FIELDS = "input,textarea,select,option,[contenteditable]:not([contenteditable=false])";

/** Presses that took hold of something. The same event goes on to a tree around that one, which stays. */
const taken = new WeakSet<Event>();

/** Eats the click that follows a drag, which would open the handle's menu or follow a link. */
function swallowClick(view: Window, isUp: boolean): void {
  let timer: number | undefined;
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const stop = () => {
    view.clearTimeout(timer);
    view.removeEventListener("click", swallow, true);
    view.removeEventListener("pointerup", wait, true);
    view.removeEventListener("pointerdown", stop, true);
  };
  // The click comes right after, but not in the same breath in every browser.
  const wait = () => {
    timer = view.setTimeout(stop, 50);
  };
  view.addEventListener("click", swallow, true);
  view.addEventListener("pointerdown", stop, true);
  if (isUp) wait();
  else view.addEventListener("pointerup", wait, true);
}

/** Scrolls what is around `element` while the pointer is near its edge, and only the way it has come. */
function scrollAtEdge(element: Element, y: number, byY: number): boolean {
  const page = element.ownerDocument.scrollingElement;
  const box = findScroller(element, "y") ?? page;
  if (!box) return false;
  const top = box === page ? 0 : box.getBoundingClientRect().top;
  const edge = Math.min(EDGE, box.clientHeight / 4);
  const before = top + edge - y;
  const after = y - (top + box.clientHeight - edge);
  const by = Math.max(before, after);
  const way = before > after ? -1 : 1;
  if (by <= 0 || Math.sign(byY) !== way) return false;
  const was = box.scrollTop;
  box.scrollBy?.({ top: way * Math.ceil(Math.min(1, by / edge) * FASTEST), behavior: "instant" });
  return box.scrollTop !== was;
}

/**
 * Follows a pointer that takes a row of a Sortable Tree along: from the handle at once, from the row
 * itself after a finger has rested on it. It only tells where the pointer is. Returns what a press
 * calls, and what breaks a drag off.
 */
export function useSortableTreeDrag(root: RefObject<Element | null>, options: TreeDragOptions) {
  const cancel = useRef<(() => void) | undefined>(undefined);
  const running = useRef(false);
  const onStart = useStableCallback(options.onStart);
  const onMove = useStableCallback(options.onMove);
  const onEnd = useStableCallback(options.onEnd);
  const { disabled } = options;

  useEffect(() => {
    if (disabled) cancel.current?.();
  }, [disabled]);
  useEffect(() => {
    // The browser asks before a finger moves whether anybody may want to stop it, so this can't wait
    // until a drag has begun.
    const element = root.current;
    const hold = (event: Event) => {
      if (running.current && event.cancelable) event.preventDefault();
    };
    element?.addEventListener("touchmove", hold, { passive: false });
    return () => {
      element?.removeEventListener("touchmove", hold);
      cancel.current?.();
    };
  }, [root]);

  const press = (event: ReactPointerEvent<HTMLElement>, id: string, onHandle: boolean) => {
    const down = event.nativeEvent;
    if (event.button !== 0 || !down.isPrimary || cancel.current || taken.has(down)) return;
    // This opens the menu of the right button there.
    if (event.ctrlKey && isApple()) return;
    if (!onHandle && (event.target as Element).closest?.(FIELDS)) return;
    taken.add(down);
    const target = event.currentTarget;
    const view = target.ownerDocument.defaultView ?? window;
    const { pointerId, clientX, clientY } = down;
    /** A finger on a row may want to scroll. On the handle it doesn't: that one has no touch action. */
    const waits = !onHandle && down.pointerType !== "mouse";
    let at = { x: clientX, y: clientY };
    let frame = 0;

    const tell = () => onMove(id, { ...at, byX: at.x - clientX, byY: at.y - clientY });
    const scroll = () => {
      frame = view.requestAnimationFrame(scroll);
      if (scrollAtEdge(target, at.y, at.y - clientY)) tell();
    };
    const start = () => {
      view.clearTimeout(timer);
      running.current = true;
      // Also over a frame, and outside the window.
      target.setPointerCapture?.(pointerId);
      onStart(id);
      frame = view.requestAnimationFrame(scroll);
      tell();
    };
    const stop = () => {
      view.clearTimeout(timer);
      view.cancelAnimationFrame(frame);
      cancel.current = undefined;
      for (const [type, listener] of listeners) {
        view.removeEventListener(type, listener, { capture: true });
      }
    };
    const finish = (drop: boolean, isUp: boolean) => {
      stop();
      if (!running.current) return;
      running.current = false;
      if (target.hasPointerCapture?.(pointerId)) target.releasePointerCapture(pointerId);
      swallowClick(view, isUp);
      onEnd(id, drop);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      // Let go where nobody saw it.
      if (event.pointerType === "mouse" && !(event.buttons & 1)) {
        finish(false, true);
        return;
      }
      at = { x: event.clientX, y: event.clientY };
      const far = Math.hypot(at.x - clientX, at.y - clientY);
      if (running.current) tell();
      else if (waits) {
        if (far > WANDER) stop();
      } else if (far >= FAR) start();
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId === pointerId) finish(true, true);
    };
    const lose = (event: PointerEvent) => {
      if (event.pointerId === pointerId) finish(false, true);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || !running.current) return;
      event.preventDefault();
      // It ends the drag, not the dialog around it.
      event.stopPropagation();
      finish(false, false);
    };
    // A link that is dragged away, a text that is marked, the menu of a long press.
    const prevent = (event: Event) => event.preventDefault();
    const listeners = [
      ["pointermove", move],
      ["pointerup", up],
      ["pointercancel", lose],
      ["keydown", key],
      ["scroll", () => running.current && tell()],
      ["dragstart", prevent],
      ["selectstart", prevent],
      ...(waits || onHandle ? [["contextmenu", prevent]] : []),
    ] as [string, EventListener][];
    const timer = waits ? view.setTimeout(start, REST) : undefined;
    for (const [type, listener] of listeners) {
      view.addEventListener(type, listener, { capture: true });
    }
    cancel.current = () => finish(false, false);
  };

  return { press, cancel: () => cancel.current?.() };
}
