"use client";

import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { isApple } from "../lib/hotkey.js";
import { useAnnounce } from "./use-announce.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface DragOrderGroup {
  id: string;
  /** What people call it. Needed once there are two groups. */
  label?: string | undefined;
  /** The ids of its items, in order. An id may be in one group only. */
  items: readonly string[];
  /** Whether it takes an item of another group. Without it, it takes any. */
  accepts?: ((item: string, from: string) => boolean) | undefined;
}

export interface DragOrderPlace {
  /** The group's id. */
  group: string;
  /** The place in the group, from 0. */
  index: number;
}

export interface DragOrderMove {
  item: string;
  from: DragOrderPlace;
  /** Where it will stand. The index counts without the item, so it is its index afterwards. */
  to: DragOrderPlace;
}

/** All words that useDragOrder writes. */
export interface DragOrderLabels {
  /** Names a handle. */
  handle: (item: string) => string;
  /** The entries of a Move menu in a list from top to bottom. */
  up: string;
  down: string;
  /** The same in a row or a grid. */
  earlier: string;
  later: string;
  toStart: string;
  toEnd: string;
  toGroup: (group: string) => string;
  /** What a screen reader says after a move. `group` is only there when there are several. */
  moved: (move: {
    item: string;
    position: number;
    count: number;
    group: string | undefined;
  }) => string;
}

export interface DragOrderOptions {
  /** The lists, in the order in which they stand on the page. One is enough. */
  groups: readonly DragOrderGroup[];
  /** Which way the items of a group follow each other. `"grid"` is for tiles that wrap. Default `"vertical"`. */
  orientation?: "vertical" | "horizontal" | "grid" | undefined;
  /** Called once for each move, when it is done. Change your data here; an item whose place stays the same glides back. */
  onMove: (move: DragOrderMove) => void;
  /** What people call an item. */
  itemLabel: (item: string) => string;
  /**
   * What a pointer takes hold of: only the `"handle"`, or the whole `"item"`. A finger has to rest on
   * an item for a moment, so that it can still scroll. Default `"handle"`.
   */
  grab?: "handle" | "item" | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<DragOrderLabels> | undefined;
}

/** One entry of a Move menu. */
export interface DragOrderChoice {
  /** `"back"`, `"forward"`, `"start"`, `"end"`, or `"group:"` and the group's id. */
  key: string;
  label: string;
  run: () => void;
}

export interface UseDragOrderReturn {
  /** For the element around the items of a group. */
  groupProps: (id: string) => {
    ref: RefCallback<HTMLElement>;
    /** There while an item is over the group. */
    "data-over": "" | undefined;
  };
  /** For each item. Its `transform` belongs to the hook. */
  itemProps: (item: string) => {
    ref: RefCallback<HTMLElement>;
    /** There while the item is being dragged. */
    "data-dragging": "" | undefined;
    onPointerDown?: ((event: ReactPointerEvent<HTMLElement>) => void) | undefined;
    style?: CSSProperties | undefined;
  };
  /** For a button in the item: it drags, takes the keys, and opens a Move menu when it is a menu's trigger. */
  handleProps: (item: string) => Pick<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "aria-label" | "disabled" | "style"
  > & {
    ref: RefCallback<HTMLElement>;
    onPointerDown?: ((event: ReactPointerEvent<HTMLElement>) => void) | undefined;
    onMouseDown?: ((event: ReactMouseEvent<HTMLElement>) => void) | undefined;
    onKeyDown?: ((event: ReactKeyboardEvent<HTMLElement>) => void) | undefined;
  };
  /** What is being dragged, and where it would land now. */
  dragging: { item: string; over: DragOrderPlace } | null;
  /** The moves that are possible for an item now, for a menu. */
  moves: (item: string) => DragOrderChoice[];
  /** Can't be seen: it tells screen readers of a move. Render it once, always. */
  region: ReactNode;
}

/** The words by default. */
export const moveMessages: DragOrderLabels = {
  handle: (item) => `Move ${item}`,
  up: "Move up",
  down: "Move down",
  earlier: "Move earlier",
  later: "Move later",
  toStart: "Move to the start",
  toEnd: "Move to the end",
  toGroup: (group) => `Move to ${group}`,
  moved: ({ item, position, count, group }) =>
    `${item}, moved to position ${position} of ${count}${group ? ` in ${group}` : ""}`,
};

/** A copy of `items` in which the one at `from` stands at `to`. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = items.slice();
  if (from < 0 || from >= items.length) return next;
  next.splice(Math.max(0, to), 0, ...next.splice(from, 1));
  return next;
}

// ---- Sums. All places are in px of the window, as they were when the drag began.

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Something that scrolls, and how far it was scrolled then. */
interface Scroller {
  element: Element;
  left: number;
  top: number;
}

interface MeasuredItem {
  id: string;
  /** Its place among all items of the group. Not all of them need to be in the page. */
  index: number;
  element: HTMLElement;
  box: Box;
}

interface MeasuredGroup {
  id: string;
  element: HTMLElement;
  /** The order when the drag began. */
  ids: readonly string[];
  box: Box;
  items: MeasuredItem[];
  /** What moves its items when it scrolls: itself, and all around it. */
  scrollers: Scroller[];
  takes: boolean;
}

interface Drag {
  item: string;
  from: DragOrderPlace;
  over: DragOrderPlace;
  box: Box;
  element: HTMLElement;
  home: MeasuredGroup;
  groups: MeasuredGroup[];
  rtl: boolean;
  /** Whether it is out of the flow and over everything. */
  lifted: boolean;
  /** Where the pointer began, and where it is. */
  startX: number;
  startY: number;
  x: number;
  y: number;
}

type Orientation = NonNullable<DragOrderOptions["orientation"]>;

/** How far a mouse goes, and a finger may wander, in px, before it means something. */
const FAR = 5;
const WANDER = 10;
/** How long a finger rests on an item before it takes hold of it, in ms. */
const REST = 250;
/** So much too late, in ms, means that the page was busy. */
const LATE = 50;
/** So near to an edge, in px, a box scrolls, and by so much in a frame at the most. */
const EDGE = 48;
const FASTEST = 16;
const GLIDE = { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/** What people type or choose in. A press there is meant for it. */
const FIELDS = "input,textarea,select,option,[contenteditable]:not([contenteditable=false])";

/** Presses that took hold of something. The same event goes on to an item around that one, which stays. */
const taken = new WeakSet<Event>();

const boxOf = (element: Element): Box => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left, top, width, height };
};
const shiftBox = (box: Box, x: number, y: number): Box => ({
  ...box,
  left: box.left + x,
  top: box.top + y,
});
const middle = ({ left, top, width, height }: Box) => ({
  x: left + width / 2,
  y: top + height / 2,
});

/** How far a point is from a box: 0 inside it. */
const distance = (x: number, y: number, { left, top, width, height }: Box) =>
  Math.hypot(Math.max(left - x, 0, x - left - width), Math.max(top - y, 0, y - top - height));

/** Where a box begins and ends along the way of a list, growing in the direction of reading. */
function span(box: Box, across: boolean, rtl: boolean): [start: number, end: number] {
  if (!across) return [box.top, box.top + box.height];
  return rtl ? [-box.left - box.width, -box.left] : [box.left, box.left + box.width];
}

function scrollersFrom(element: Element): Scroller[] {
  const page = element.ownerDocument.scrollingElement;
  const found: Scroller[] = [];
  const add = (element: Element) =>
    found.push({ element, left: element.scrollLeft, top: element.scrollTop });
  for (let at: Element | null = element; at; at = at.parentElement) {
    if (at === page || at === element.ownerDocument.body) continue;
    const { overflowX, overflowY } = getComputedStyle(at);
    if (/auto|scroll/.test(overflowX + overflowY)) add(at);
  }
  if (page) add(page);
  return found;
}

/** How far things have moved with their scrollers since the drag began. */
function scrolled(scrollers: readonly Scroller[]) {
  let x = 0;
  let y = 0;
  for (const { element, left, top } of scrollers) {
    x += left - element.scrollLeft;
    y += top - element.scrollTop;
  }
  return { x, y };
}

/** The place after the last tile, for one that comes from another group. */
function tileAfter({ items, box }: MeasuredGroup, size: Box, rtl: boolean): Box {
  const last = items[items.length - 1]?.box;
  const first = items[0]?.box;
  if (!last || !first) return { ...size, left: box.left, top: box.top };
  const below = items.find((item) => item.box.top > first.top + first.height / 2)?.box;
  const second = items[1]?.box;
  const beside = second && Math.abs(second.top - first.top) < first.height / 2 ? second : undefined;
  const step = beside ? Math.abs(beside.left - first.left) : last.width;
  const left = rtl ? last.left - step : last.left + step;
  const fits = rtl ? left >= box.left - 1 : left + last.width <= box.left + box.width + 1;
  if (fits) return { ...last, left };
  const row = below ? below.top - first.top : first.height + (step - first.width);
  return { ...last, left: first.left, top: last.top + row };
}

/** The place in a group for an item that is at `at` now. */
function placeIn(drag: Drag, group: MeasuredGroup, at: Box, orientation: Orientation): number {
  const { home, from, item, rtl } = drag;
  const atHome = group === home;
  const { x, y } = scrolled(group.scrollers);
  const now = (box: Box) => shiftBox(box, x, y);

  if (orientation === "grid") {
    const slots = group.items.map(({ index, box }) => ({ index, box }));
    if (!atHome) {
      const index = (group.items[group.items.length - 1]?.index ?? group.ids.length - 1) + 1;
      slots.push({ index, box: tileAfter(group, at, rtl) });
    }
    const here = middle(at);
    let best = { index: atHome ? from.index : group.ids.length, far: Number.POSITIVE_INFINITY };
    for (const { index, box } of slots) {
      const there = middle(now(box));
      const far = Math.hypot(there.x - here.x, there.y - here.y);
      if (far < best.far) best = { index, far };
    }
    return best.index;
  }

  const across = orientation === "horizontal";
  const [start, end] = span(at, across, rtl);
  const centre = (box: Box) => {
    const [a, b] = span(now(box), across, rtl);
    return (a + b) / 2;
  };
  if (atHome) {
    // Its edge has to pass the middle of a neighbour, which holds for a tall one beside a short one.
    let index = from.index;
    for (const other of group.items) {
      if (other.id === item) continue;
      if (other.index < from.index && start < centre(other.box)) index -= 1;
      if (other.index > from.index && end > centre(other.box)) index += 1;
    }
    return index;
  }
  const next = group.items.find(({ box }) => centre(box) > (start + end) / 2);
  if (next) return next.index;
  const last = group.items[group.items.length - 1];
  return last ? last.index + 1 : group.ids.length;
}

/** How far each item stands aside, for the place where the dragged one would land. */
function slides(drag: Drag, orientation: Orientation): Map<HTMLElement, { x: number; y: number }> {
  const { item, home, from, over, groups, box, rtl } = drag;
  const result = new Map<HTMLElement, { x: number; y: number }>();
  const target = groups.find(({ id }) => id === over.group) ?? home;
  const away = target !== home;

  if (orientation === "grid") {
    const go = (group: MeasuredGroup, newIndex: (index: number) => number) => {
      const boxes = new Map(group.items.map(({ index, box }) => [index, box]));
      const last = group.items[group.items.length - 1];
      if (last && group !== home) boxes.set(last.index + 1, tileAfter(group, box, rtl));
      for (const { id, index, element, box } of group.items) {
        const to = boxes.get(newIndex(index));
        if (id === item || !to) continue;
        result.set(element, { x: to.left - box.left, y: to.top - box.top });
      }
    };
    const end = away ? Number.POSITIVE_INFINITY : over.index;
    go(home, (index) => {
      if (index > from.index && index <= end) return index - 1;
      return index < from.index && index >= end ? index + 1 : index;
    });
    if (away) go(target, (index) => (index >= over.index ? index + 1 : index));
    return result;
  }

  const across = orientation === "horizontal";
  const [start, end] = span(box, across, rtl);
  const at = (index: number) => home.items.find((other) => other.index === index)?.box;
  const next = at(from.index + 1);
  const previous = at(from.index - 1);
  const gap = next
    ? span(next, across, rtl)[0] - end
    : previous
      ? start - span(previous, across, rtl)[1]
      : 0;
  /** What the item takes up, with the room to its neighbour. */
  const pitch = end - start + gap;
  const slide = (element: HTMLElement, by: number) =>
    result.set(element, across ? { x: rtl ? -by : by, y: 0 } : { x: 0, y: by });
  for (const { id, index, element } of home.items) {
    if (id === item) continue;
    const until = away ? Number.POSITIVE_INFINITY : over.index;
    slide(
      element,
      index > from.index && index <= until
        ? -pitch
        : index < from.index && index >= until
          ? pitch
          : 0,
    );
  }
  if (away) {
    for (const { index, element } of target.items) slide(element, index >= over.index ? pitch : 0);
  }
  return result;
}

// ---- Styles for the time of a drag.

/** Sets styles on elements, and puts back what was there. */
function createWardrobe() {
  const before = new Map<HTMLElement, Map<string, string>>();
  return {
    dress(element: HTMLElement, styles: Record<string, string>) {
      let own = before.get(element);
      if (!own) {
        own = new Map();
        before.set(element, own);
      }
      for (const [name, value] of Object.entries(styles)) {
        if (!own.has(name)) own.set(name, element.style.getPropertyValue(name));
        element.style.setProperty(name, value);
      }
    },
    undress() {
      for (const [element, own] of before) {
        for (const [name, value] of own) element.style.setProperty(name, value);
      }
      before.clear();
    },
  };
}
type Wardrobe = ReturnType<typeof createWardrobe>;

/** Whether a box around the item, but not around all groups, would cut it off on its way. */
function isClipped(element: HTMLElement, groups: readonly MeasuredGroup[]): boolean {
  for (let at = element.parentElement; at; at = at.parentElement) {
    const around = at;
    if (groups.every((group) => around !== group.element && around.contains(group.element))) {
      return false;
    }
    const { overflowX, overflowY } = getComputedStyle(at);
    if (overflowX !== "visible" || overflowY !== "visible") return true;
  }
  return false;
}

/**
 * Takes the item out of the flow and over everything else, where nothing cuts it off, by the browser's
 * own top layer: so it is the same element in the same place of the document. Its neighbour keeps the
 * room it had. Returns the way back, or `undefined` where the browser can't.
 */
function lift(
  { element, box, home }: Drag,
  across: boolean,
  { dress }: Wardrobe,
): (() => void) | undefined {
  if (typeof element.showPopover !== "function" || element.hasAttribute("popover"))
    return undefined;
  const style = getComputedStyle(element);
  if (style.display.startsWith("table")) return undefined;

  const next = element.nextElementSibling as HTMLElement | null;
  const previous = element.previousElementSibling as HTMLElement | null;
  const group = home.element;
  const rtl = getComputedStyle(group).direction === "rtl";
  const startOf = (of: HTMLElement) => span(boxOf(of), across, rtl)[0];
  const sizeOf = () => (across ? group.scrollWidth : group.scrollHeight);
  const was = next ? startOf(next) : sizeOf();
  const { height } = boxOf(group);

  // What the browser would give to anything in the top layer. The item keeps its own.
  const own: Record<string, string> = {};
  for (const side of ["top", "right", "bottom", "left"]) {
    for (const name of [`padding-${side}`, `border-${side}-width`, `border-${side}-style`]) {
      own[name] = style.getPropertyValue(name);
    }
    own[`border-${side}-color`] = style.getPropertyValue(`border-${side}-color`);
  }
  for (const name of ["color", "background-color", "overflow-x", "overflow-y"]) {
    own[name] = style.getPropertyValue(name);
  }
  dress(element, {
    ...own,
    position: "fixed",
    inset: "auto",
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    "max-width": "none",
    "max-height": "none",
    "box-sizing": "border-box",
    margin: "0",
  });
  element.setAttribute("popover", "manual");
  element.showPopover();

  const [neighbour, side] = next
    ? [next, across ? (rtl ? "margin-right" : "margin-left") : "margin-top"]
    : [previous, across ? (rtl ? "margin-left" : "margin-right") : "margin-bottom"];
  if (neighbour) {
    // Twice, as margins that meet become one.
    for (let turn = 0; turn < 2; turn += 1) {
      const missing = was - (next ? startOf(next) : sizeOf());
      if (Math.abs(missing) < 0.5) break;
      const margin = Number.parseFloat(getComputedStyle(neighbour).getPropertyValue(side)) || 0;
      dress(neighbour, { [side]: `${margin + missing}px` });
    }
  }
  if (boxOf(group).height < height - 0.5) {
    dress(group, { "box-sizing": "border-box", "min-height": `${height}px` });
  }
  return () => element.removeAttribute("popover");
}

/** Eats the click that follows a drag, which would open the handle's menu or follow a link. */
function swallowClick(view: Window, isUp: boolean): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const stop = () => {
    clearTimeout(timer);
    view.removeEventListener("click", swallow, true);
    view.removeEventListener("pointerup", wait, true);
    view.removeEventListener("pointerdown", stop, true);
  };
  // The click comes right after, but not in the same breath in every browser.
  const wait = () => {
    timer = setTimeout(stop, 50);
  };
  view.addEventListener("click", swallow, true);
  view.addEventListener("pointerdown", stop, true);
  if (isUp) wait();
  else view.addEventListener("pointerup", wait, true);
}

/** Base UI's events know a way to keep its own handlers from running. */
const keepToOurselves = (event: object) =>
  (event as { preventBaseUIHandler?: () => void }).preventBaseUIHandler?.();

/**
 * Lets people put things in another order: by dragging with a mouse, a pen or a finger, with Alt and
 * an arrow key, or from a menu made of `moves`. The items themselves move, so what is typed or played
 * in them goes on.
 */
export function useDragOrder(options: DragOrderOptions): UseDragOrderReturn {
  const { groups, orientation = "vertical", grab = "handle", disabled = false } = options;
  const labels = { ...moveMessages, ...dropUndefined(options.labels) };
  const reduced = useReducedMotion();
  const { announce, region } = useAnnounce();
  const [dragging, setDragging] = useState<UseDragOrderReturn["dragging"]>(null);

  const items = useRef(new Map<string, HTMLElement>());
  const handles = useRef(new Map<string, HTMLElement>());
  const boxes = useRef(new Map<string, HTMLElement>());
  const refs = useRef(new Map<string, RefCallback<HTMLElement>>());
  const drag = useRef<Drag | null>(null);
  const gliding = useRef<Animation[]>([]);
  /** Breaks off a press or a drag. */
  const cancel = useRef<(() => void) | undefined>(undefined);
  /** A move that the owner hasn't taken over yet, to be told once it has. */
  const untold = useRef<DragOrderMove | null>(null);

  const find = (item: string): DragOrderPlace | undefined => {
    for (const { id, items } of groups) {
      const index = items.indexOf(item);
      if (index >= 0) return { group: id, index };
    }
    return undefined;
  };
  const takes = (group: DragOrderGroup, item: string, from: string) =>
    group.id === from || (group.accepts?.(item, from) ?? true);

  // ---- A move is done.

  /** Where the items of some groups are on the screen, also while they are on their way. */
  const look = (ids: readonly string[]) => {
    const places = new Map<string, Box>();
    for (const { id, items: all } of groups) {
      if (!ids.includes(id)) continue;
      for (const item of all) {
        const element = items.current.get(item);
        if (element) places.set(item, boxOf(element));
      }
    }
    return places;
  };
  /** Puts items that are still on their way where they belong, or they would be measured in between. */
  const land = () => {
    for (const animation of gliding.current.splice(0)) animation.cancel();
  };
  /** Lets items glide from where they were, and brings one of them into view if a key or a menu has moved it. */
  const glide = (from: Map<string, Box>, follow?: string) => {
    land();
    const ways: [HTMLElement, number, number][] = [];
    for (const [item, box] of reduced ? [] : from) {
      const element = items.current.get(item);
      if (!element?.isConnected) continue;
      const now = boxOf(element);
      const [x, y] = [box.left - now.left, box.top - now.top];
      if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) ways.push([element, x, y]);
    }
    // Before it glides: until then it is where it will be, and after that where it was, which may be all that shows.
    if (follow !== undefined) {
      items.current.get(follow)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
    for (const [element, x, y] of ways) {
      const way = [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }];
      const animation = element.animate?.(way, GLIDE);
      if (animation) gliding.current.push(animation);
    }
  };
  const same = (a: DragOrderPlace, b: DragOrderPlace) => a.group === b.group && a.index === b.index;

  /** Asks the owner for a move. An item that he leaves where it is glides back there. */
  const commit = useStableCallback(
    (move: DragOrderMove, from: Map<string, Box>, keepFocus: boolean) => {
      untold.current = move;
      try {
        flushSync(() => {
          setDragging(null);
          options.onMove(move);
        });
      } finally {
        glide(from, keepFocus ? move.item : undefined);
      }
      if (!keepFocus) return;
      const focus = () => {
        const handle = handles.current.get(move.item);
        const active = handle?.ownerDocument.activeElement;
        // In another group it is another element. Whoever has gone on to something else stays there.
        if (handle && (!active || active === handle.ownerDocument.body)) {
          handle.focus({ preventScroll: true });
        }
      };
      focus();
      // A menu gives the focus back only when it has closed, to a button that may be gone by then.
      requestAnimationFrame(() => requestAnimationFrame(focus));
    },
  );
  const moveTo = useStableCallback((item: string, to: DragOrderPlace) => {
    const from = find(item);
    if (!from || disabled || drag.current || same(from, to)) return;
    commit({ item, from, to }, look([from.group, to.group]), true);
  });

  useEffect(() => {
    const move = untold.current;
    const group = groups.find(({ id }) => id === move?.to.group);
    if (!move || group?.items[move.to.index] !== move.item) return;
    untold.current = null;
    announce(
      labels.moved({
        item: options.itemLabel(move.item),
        position: move.to.index + 1,
        count: group.items.length,
        group: groups.length > 1 ? group.label : undefined,
      }),
    );
  });

  // ---- Dragging.

  const measure = (item: string, x: number, y: number): Drag | undefined => {
    const from = find(item);
    const element = items.current.get(item);
    if (!from || !element) return undefined;
    const measured = groups.flatMap((group): MeasuredGroup[] => {
      const box = boxes.current.get(group.id);
      if (!box) return [];
      return [
        {
          id: group.id,
          element: box,
          ids: group.items,
          box: boxOf(box),
          items: group.items.flatMap((id, index) => {
            const element = items.current.get(id);
            return element ? [{ id, index, element, box: boxOf(element) }] : [];
          }),
          scrollers: scrollersFrom(box),
          takes: takes(group, item, from.group),
        },
      ];
    });
    const home = measured.find(({ id }) => id === from.group);
    if (!home) return undefined;
    return {
      ...{ item, from, element, home, groups: measured, over: from, box: boxOf(element) },
      rtl: getComputedStyle(home.element).direction === "rtl",
      lifted: false,
      ...{ startX: x, startY: y, x, y },
    };
  };

  const begin = useStableCallback((item: string, press: PressStart) => {
    const { view, pointerId, target, x, y } = press;
    land();
    const now = measure(item, x, y);
    if (!now) return undefined;
    const wardrobe = createWardrobe();
    const { dress } = wardrobe;
    /** What stands aside for it. */
    let aside: HTMLElement[] = [];
    drag.current = now;
    const { element, home } = now;
    const putDown =
      orientation !== "grid" && now.groups.length > 1 && isClipped(element, now.groups)
        ? lift(now, orientation === "horizontal", wardrobe)
        : undefined;
    now.lifted = putDown !== undefined;
    if (!now.lifted) {
      const over = (element: HTMLElement) =>
        dress(element, {
          "z-index": "1",
          ...(getComputedStyle(element).position === "static" && { position: "relative" }),
        });
      over(element);
      // A group that is painted later would lie on it.
      if (now.groups.length > 1) over(home.element);
    }
    dress(element, { transition: "none" });
    dress(target, { cursor: "grabbing" });
    // Also over a frame, and outside the window.
    target.setPointerCapture?.(pointerId);

    const update = () => {
      const { x: scrollX, y: scrollY } = now.lifted ? { x: 0, y: 0 } : scrolled(home.scrollers);
      const [byX, byY] = [now.x - now.startX, now.y - now.startY];
      dress(element, { transform: `translate(${byX - scrollX}px, ${byY - scrollY}px)` });

      let target: MeasuredGroup = home;
      let nearest = Number.POSITIVE_INFINITY;
      for (const group of now.groups) {
        // The group's own scrolling moves what is in it, not the group.
        const { x, y } = scrolled(group.scrollers.filter((it) => it.element !== group.element));
        const far = distance(now.x, now.y, shiftBox(group.box, x, y));
        // Over one that doesn't take it, the item would go back to where it was.
        if (!group.takes && far > 0) continue;
        if (far < nearest) {
          nearest = far;
          target = group;
        }
      }
      const index = target.takes
        ? placeIn(now, target, shiftBox(now.box, byX, byY), orientation)
        : now.from.index;
      const over = target.takes ? { group: target.id, index } : now.from;
      if (same(over, now.over)) return;
      now.over = over;
      const ways = slides(now, orientation);
      // The items of a group that it has left again go back.
      for (const other of aside) if (!ways.has(other)) ways.set(other, { x: 0, y: 0 });
      aside = [...ways].flatMap(([other, { x, y }]) => (x || y ? [other] : []));
      for (const [other, { x, y }] of ways) {
        dress(other, {
          transition: reduced ? "none" : `transform ${GLIDE.duration}ms ${GLIDE.easing}`,
          transform: x || y ? `translate(${x}px, ${y}px)` : "",
        });
      }
      setDragging({ item, over });
    };

    // Near an edge the nearest box that can still go that way scrolls, and only the way one has come.
    let frame = 0;
    const scroll = () => {
      frame = requestAnimationFrame(scroll);
      const group = now.groups.find(({ id }) => id === now.over.group) ?? home;
      let moved = false;
      for (const across of [false, true]) {
        const [at, start] = across ? [now.x, now.startX] : [now.y, now.startY];
        for (const { element: scroller } of group.scrollers) {
          const isPage = scroller === scroller.ownerDocument.scrollingElement;
          const box = boxOf(scroller);
          const low = isPage ? 0 : across ? box.left : box.top;
          const size = across ? scroller.clientWidth : scroller.clientHeight;
          const edge = Math.min(EDGE, size / 4);
          const before = low + edge - at;
          const after = at - (low + size - edge);
          const by = Math.max(before, after);
          if (by <= 0 || Math.sign(at - start) !== (before > after ? -1 : 1)) continue;
          const speed = Math.ceil(Math.min(1, by / edge) * FASTEST) * (before > after ? -1 : 1);
          const was = across ? scroller.scrollLeft : scroller.scrollTop;
          scroller.scrollBy?.({ [across ? "left" : "top"]: speed, behavior: "instant" });
          if ((across ? scroller.scrollLeft : scroller.scrollTop) === was) continue;
          moved = true;
          break;
        }
      }
      if (moved) update();
    };
    frame = requestAnimationFrame(scroll);
    setDragging({ item, over: now.over });

    return {
      update(x: number, y: number) {
        now.x = x;
        now.y = y;
        update();
      },
      rescroll: update,
      end(drop: boolean, isUp: boolean) {
        cancelAnimationFrame(frame);
        drag.current = null;
        const from = look([home.id, now.over.group]);
        putDown?.();
        wardrobe.undress();
        if (target.hasPointerCapture?.(pointerId)) target.releasePointerCapture(pointerId);
        swallowClick(view, isUp);
        if (drop && !same(now.from, now.over)) {
          const handle = handles.current.get(item);
          const focused = handle !== undefined && handle === handle.ownerDocument.activeElement;
          commit({ item, from: now.from, to: now.over }, from, focused);
          return;
        }
        setDragging(null);
        glide(from);
      },
    };
  });

  const press = (event: ReactPointerEvent<HTMLElement>, item: string, onHandle: boolean) => {
    const down = event.nativeEvent;
    if (event.button !== 0 || !down.isPrimary || cancel.current || taken.has(down)) return;
    // This opens the menu of the right button there.
    if (event.ctrlKey && isApple()) return;
    if (!onHandle && (event.target as Element).closest?.(FIELDS)) return;
    taken.add(down);
    const target = event.currentTarget;
    const view = target.ownerDocument.defaultView ?? window;
    const { pointerId, clientX, clientY } = down;
    /** A finger on an item may want to scroll. On the handle it doesn't: that one has no touch action. */
    const waits = !onHandle && down.pointerType !== "mouse";
    let running: ReturnType<typeof begin>;
    let timer: number | undefined;
    let at = { x: clientX, y: clientY };

    const start = () => {
      window.clearTimeout(timer);
      running = begin(item, { view, pointerId, target, x: clientX, y: clientY });
      if (running) running.update(at.x, at.y);
      else stop();
    };
    const stop = () => {
      window.clearTimeout(timer);
      cancel.current = undefined;
      for (const [type, listener] of listeners) {
        view.removeEventListener(type, listener, { capture: true });
      }
    };
    const finish = (drop: boolean, isUp: boolean) => {
      stop();
      running?.end(drop, isUp);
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
      if (running) running.update(at.x, at.y);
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
      if (event.key !== "Escape" || event.isComposing || !running) return;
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
      ["scroll", () => running?.rescroll()],
      ["dragstart", prevent],
      ["selectstart", prevent],
      ...(waits || onHandle ? [["contextmenu", prevent]] : []),
    ] as [string, EventListener][];
    const rest = (wait: number) => {
      const due = performance.now() + wait;
      timer = window.setTimeout(() => {
        // The page was busy, as when it lays out a long list. What the finger did meanwhile only comes after this.
        if (performance.now() - due > LATE) rest(LATE);
        else start();
      }, wait);
    };
    if (waits) rest(REST);
    for (const [type, listener] of listeners) {
      view.addEventListener(type, listener, { capture: true });
    }
    cancel.current = () => finish(false, false);
  };

  // The list may be another one now, and what was measured no longer true.
  useIsomorphicLayoutEffect(() => {
    if (!cancel.current) return;
    const changed = drag.current?.groups.some(({ id, ids }) => {
      const now = groups.find((group) => group.id === id)?.items;
      return now !== ids && (now?.length !== ids.length || ids.some((it, i) => it !== now[i]));
    });
    if (disabled || changed) cancel.current();
  });
  useEffect(() => () => cancel.current?.(), []);

  // ---- Keys.

  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>, item: string) => {
    const arrow = /^Arrow(Up|Down|Left|Right)$/.exec(event.key)?.[1];
    if (!arrow || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Also where there is nowhere to go: with Left the browser would leave the page.
    event.preventDefault();
    keepToOurselves(event);
    const from = find(item);
    if (!from || drag.current) return;
    const { items: list } = groups.find(({ id }) => id === from.group) as DragOrderGroup;
    const across = arrow === "Left" || arrow === "Right";
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const by = arrow === "Up" || arrow === (rtl ? "Right" : "Left") ? -1 : 1;

    if (across === (orientation !== "vertical")) {
      const index = from.index + by;
      if (index >= 0 && index < list.length) moveTo(item, { group: from.group, index });
    } else if (orientation === "grid") {
      const index = tileBeyond(list, from.index, by, items.current);
      if (index !== undefined) moveTo(item, { group: from.group, index });
    } else {
      const place = groups.findIndex(({ id }) => id === from.group);
      const rest = by > 0 ? groups.slice(place + 1) : groups.slice(0, place).reverse();
      const next = rest.find((group) => takes(group, item, from.group));
      if (next) moveTo(item, { group: next.id, index: Math.min(from.index, next.items.length) });
    }
  };

  const moves = (item: string): DragOrderChoice[] => {
    const from = find(item);
    if (!from || disabled) return [];
    const { group, index } = from;
    const last = (groups.find(({ id }) => id === group)?.items.length ?? 1) - 1;
    const vertical = orientation === "vertical";
    const choice = (key: string, label: string, to: DragOrderPlace): DragOrderChoice => ({
      ...{ key, label },
      run: () => moveTo(item, to),
    });
    return [
      // From the second place, the start is only one step away.
      index > 0 &&
        choice("back", vertical ? labels.up : labels.earlier, { group, index: index - 1 }),
      index < last &&
        choice("forward", vertical ? labels.down : labels.later, { group, index: index + 1 }),
      index > 1 && choice("start", labels.toStart, { group, index: 0 }),
      index < last - 1 && choice("end", labels.toEnd, { group, index: last }),
      ...groups.map(
        (other) =>
          other.id !== group &&
          takes(other, item, group) &&
          choice(`group:${other.id}`, labels.toGroup(other.label ?? other.id), {
            group: other.id,
            index: other.items.length,
          }),
      ),
    ].filter((entry): entry is DragOrderChoice => Boolean(entry));
  };

  // ---- What goes on the elements. A ref stays the same function, or React would set it anew each time.

  const refOf = (
    kind: "item" | "handle" | "group",
    id: string,
    { current }: { current: Map<string, HTMLElement> },
  ) => {
    const key = `${kind}:${id}`;
    let ref = refs.current.get(key);
    if (!ref) {
      // The browser asks before a finger moves whether anybody may want to stop it, so this can't wait
      // until a drag has begun.
      const hold = (event: Event) => {
        if (drag.current && event.cancelable) event.preventDefault();
      };
      ref = (element) => {
        if (kind === "group") {
          current.get(id)?.removeEventListener("touchmove", hold);
          element?.addEventListener("touchmove", hold, { passive: false });
        }
        if (element) current.set(id, element);
        else current.delete(id);
      };
      refs.current.set(key, ref);
    }
    return ref;
  };

  return {
    groupProps: (id) => ({
      ref: refOf("group", id, boxes),
      "data-over": dragging?.over.group === id ? "" : undefined,
    }),
    itemProps: (item) => ({
      ref: refOf("item", item, items),
      "data-dragging": dragging?.item === item ? "" : undefined,
      ...(grab === "item" &&
        !disabled && {
          onPointerDown: (event) => press(event, item, false),
          style: { WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none" },
        }),
    }),
    handleProps: (item) => ({
      ref: refOf("handle", item, handles),
      "aria-label": labels.handle(options.itemLabel(item)),
      ...(disabled
        ? { disabled: true }
        : {
            onPointerDown: (event) => {
              press(event, item, true);
              // A menu that opens as soon as the button goes down would be open before anybody drags.
              // Without these two events it opens with the click, which a drag swallows.
              keepToOurselves(event);
            },
            onMouseDown: keepToOurselves,
            onKeyDown: (event) => onKeyDown(event, item),
            style: { touchAction: "none", WebkitTouchCallout: "none", WebkitUserSelect: "none" },
          }),
    }),
    dragging,
    moves,
    region,
  };
}

interface PressStart {
  view: Window;
  pointerId: number;
  /** What was pressed: the handle or the item. */
  target: HTMLElement;
  x: number;
  y: number;
}

/** So that a word that is left undefined doesn't take the place of the one by default. */
function dropUndefined<T extends object>(object: T | undefined): Partial<T> {
  return Object.fromEntries(
    Object.entries(object ?? {}).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}

/** The tile above or below another one: the nearest in the next row. */
function tileBeyond(
  list: readonly string[],
  from: number,
  by: number,
  elements: Map<string, HTMLElement>,
): number | undefined {
  const own = elements.get(list[from] ?? "");
  if (!own) return undefined;
  // Not where they are on the screen: they may still be on their way there.
  const placeOf = ({ offsetLeft, offsetTop, offsetWidth, offsetHeight }: HTMLElement) =>
    middle({ left: offsetLeft, top: offsetTop, width: offsetWidth, height: offsetHeight });
  const here = placeOf(own);
  const found = list.flatMap((id, index) => {
    const element = elements.get(id);
    if (!element || (index - from) * by <= 0) return [];
    const there = placeOf(element);
    const down = (there.y - here.y) * by;
    // Another row counts for more than anything beside it.
    return down > own.offsetHeight / 2
      ? [{ index, far: down * 1000 + Math.abs(there.x - here.x) }]
      : [];
  });
  return found.sort((a, b) => a.far - b.far)[0]?.index;
}
