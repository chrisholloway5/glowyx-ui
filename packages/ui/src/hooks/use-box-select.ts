"use client";

import {
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  useRef,
  useState,
} from "react";
import { usePointerDrag } from "./use-pointer-drag.js";
import { useStableCallback } from "./use-stable-callback.js";

/** The box that is drawn, in px from the top left corner of the area. */
export interface BoxSelectRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UseBoxSelectOptions {
  /**
   * Called with the `data-id` of each item that the box touches, in the order of the page, when that
   * changes. `additive`: Shift, Ctrl or Command was held at the start. A click beside the items says
   * that there are none.
   */
  onSelect: (ids: string[], info: { additive: boolean }) => void;
  /** Called at the end. `canceled`: by Escape, for one, so put back what was chosen before. */
  onEnd?: ((info: { canceled: boolean }) => void) | undefined;
  /** Which elements are items. Default `"[data-id]"`. */
  selector?: string | undefined;
  /** How far the pointer goes before it draws, in px. Default `4`. */
  distance?: number | undefined;
  /** Default `true`. */
  enabled?: boolean | undefined;
}

export interface UseBoxSelectReturn {
  /** For the element that you draw as the box. `null` while there is none. */
  rect: BoxSelectRect | null;
  /** For the area around the items, which needs `position: relative`. */
  boxProps: Pick<HTMLAttributes<HTMLElement>, "onPointerDown" | "onMouseDown" | "style">;
}

/** What has a use of its own for a press. */
const CONTROLS =
  "a,button,input,label,select,summary,textarea,[contenteditable],[draggable=true],[role=button],[tabindex='0']";
/** So near to an edge the area scrolls along, in px. */
const EDGE = 16;
/** How fast it scrolls, in px a millisecond. */
const SPEED = 0.6;

const between = (value: number, least: number, most: number) =>
  Math.max(least, Math.min(value, most));

/** The nearest thing that scrolls this way: the area itself, something around it, or the page. */
function scrollerOf(area: Element, way: "left" | "top"): Element {
  for (let at: Element | null = area; at; at = at.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(at);
    const isLonger =
      way === "top" ? at.scrollHeight > at.clientHeight : at.scrollWidth > at.clientWidth;
    if (isLonger && /auto|scroll/.test(way === "top" ? overflowY : overflowX)) return at;
  }
  return document.documentElement;
}

/** Draws from `down` on, until `stop`. The items are measured once, and move with the area. */
function drawBox(
  area: HTMLElement,
  down: PointerEvent,
  selector: string,
  show: (rect: BoxSelectRect) => void,
  tell: (ids: string[]) => void,
) {
  const { clientWidth, scrollWidth, scrollHeight } = area;
  // From right to left it begins at the right, and what is scrolled to lies before 0.
  const start = getComputedStyle(area).direction === "rtl" ? clientWidth - scrollWidth : 0;
  const place = (clientX: number, clientY: number) => {
    const { left, top } = area.getBoundingClientRect();
    return {
      x: clientX - left - area.clientLeft + area.scrollLeft,
      y: clientY - top - area.clientTop + area.scrollTop,
    };
  };
  const items = Array.from(area.querySelectorAll<HTMLElement>(selector), (item) => {
    const { left, top, width, height } = item.getBoundingClientRect();
    return { id: item.dataset.id, ...place(left, top), width, height };
  });
  const from = place(down.clientX, down.clientY);
  const scrollers = { left: scrollerOf(area, "left"), top: scrollerOf(area, "top") };
  let last = down;
  let told: string | undefined;

  const draw = () => {
    const to = place(last.clientX, last.clientY);
    // Not over the end of the area: what is drawn there would make it longer and longer.
    to.x = between(to.x, start, start + scrollWidth);
    to.y = between(to.y, 0, scrollHeight);
    const x = Math.min(from.x, to.x);
    const y = Math.min(from.y, to.y);
    const width = Math.abs(to.x - from.x);
    const height = Math.abs(to.y - from.y);
    show({ x, y, width, height });
    const ids = items.flatMap((item) =>
      item.id !== undefined &&
      item.x < x + width &&
      item.x + item.width > x &&
      item.y < y + height &&
      item.y + item.height > y
        ? item.id
        : [],
    );
    const text = JSON.stringify(ids);
    if (text === told) return;
    told = text;
    tell(ids);
  };

  /** Scrolls by so many px what scrolls this way, when the pointer is at one of its edges. */
  const scrollAlong = (way: "left" | "top", by: number) => {
    const scroller = scrollers[way];
    const { left, right, top, bottom } =
      scroller === document.documentElement
        ? new DOMRect(0, 0, innerWidth, innerHeight)
        : scroller.getBoundingClientRect();
    const [at, near, far] =
      way === "top" ? [last.clientY, top, bottom] : [last.clientX, left, right];
    const step = at < near + EDGE ? -by : at > far - EDGE ? by : 0;
    if (step) scroller.scrollBy({ [way]: step, behavior: "instant" });
  };

  /** A pointer that rests at an edge moves no more, so this goes by frames. */
  let before = performance.now();
  const scroll = (now: number) => {
    const by = Math.min(50, now - before) * SPEED;
    before = now;
    frame = requestAnimationFrame(scroll);
    scrollAlong("left", by);
    scrollAlong("top", by);
  };
  let frame = requestAnimationFrame(scroll);
  document.addEventListener("scroll", draw, true);

  return {
    move(event: PointerEvent) {
      last = event;
      draw();
    },
    stop() {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", draw, true);
    },
  };
}

/**
 * Chooses many things by drawing a box around them with the mouse, as on a desktop. It begins beside
 * the items, and on no button or field. A finger scrolls, as everywhere.
 */
export function useBoxSelect({
  onSelect,
  onEnd,
  selector = "[data-id]",
  distance = 4,
  enabled = true,
}: UseBoxSelectOptions): UseBoxSelectReturn {
  const [rect, setRect] = useState<BoxSelectRect | null>(null);
  const pressed = useRef<{ area: HTMLElement; down: PointerEvent; additive: boolean } | null>(null);
  const drawn = useRef<ReturnType<typeof drawBox> | null>(null);
  const tell = useStableCallback(onSelect);

  const drag = usePointerDrag({
    disabled: !enabled,
    onMove: ({ event }) => {
      if (!pressed.current) return;
      const { area, down, additive } = pressed.current;
      if (!drawn.current) {
        const way = Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY);
        if (way < distance) return;
        drawn.current = drawBox(area, down, selector, setRect, (ids) => tell(ids, { additive }));
      }
      drawn.current.move(event);
    },
    onEnd: ({ canceled }) => {
      const isClick = !drawn.current;
      const additive = pressed.current?.additive ?? false;
      drawn.current?.stop();
      drawn.current = null;
      pressed.current = null;
      setRect(null);
      if (isClick) {
        if (canceled || additive) return;
        onSelect([], { additive });
      }
      onEnd?.({ canceled });
    },
  });

  if (!enabled) return { rect: null, boxProps: {} };

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    const area = event.currentTarget;
    if (event.pointerType === "touch" || pressed.current) return;
    const taken = (event.target as Element).closest(`${selector},${CONTROLS}`);
    if (taken && taken !== area && area.contains(taken)) return;
    // The bars of an area that scrolls are a part of it for the browser.
    const { left, top } = area.getBoundingClientRect();
    const x = event.clientX - left - area.clientLeft;
    const y = event.clientY - top - area.clientTop;
    if (x < 0 || y < 0 || x > area.clientWidth || y > area.clientHeight) return;
    const { shiftKey, ctrlKey, metaKey, nativeEvent: down } = event;
    pressed.current = { area, down, additive: shiftKey || ctrlKey || metaKey };
    drag.onPointerDown?.(event);
    // Another button, or an area further inside that has taken it.
    if (!area.hasAttribute("data-dragging")) pressed.current = null;
  };

  return {
    rect,
    boxProps: {
      onPointerDown,
      onMouseDown: drag.onMouseDown,
      style: { userSelect: "none", WebkitUserSelect: "none" },
    },
  };
}
