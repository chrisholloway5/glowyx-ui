"use client";

import { type RefCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

export interface UseOverflowItemsOptions {
  /** How many items there are. */
  count: number;
  /**
   * The width kept for the "more" button, in px. Default: the button's own, measured once it is there.
   */
  reserve?: number | undefined;
  /**
   * An item's rank: the lowest goes first, and one with `Infinity` never goes. Default: all have the
   * same, 0.
   */
  priority?: ((index: number) => number) | undefined;
  /**
   * Which of the items with the same rank go first: those at the `"end"`, those at the `"start"`, or
   * those in the `"middle"`, where the first and the last item stay longest. Default `"end"`.
   */
  direction?: "end" | "middle" | "start" | undefined;
}

export interface UseOverflowItemsReturn {
  /** For the row. */
  ref: RefCallback<HTMLElement>;
  /** For each item, by its place. The same function each time for the same place. */
  itemRef: (index: number) => RefCallback<HTMLElement>;
  /** For the button that opens the rest. Draw it only while something is hidden. */
  moreRef: RefCallback<HTMLElement>;
  /** The places of the items that don't fit, in order. Empty on a server and before the first measure. */
  hidden: ReadonlySet<number>;
}

const none: ReadonlySet<number> = new Set();

/**
 * Out of the row but still laid out, so that it can be measured again. Far off, it has the room not to
 * wrap. Fixed, it makes nothing scroll, except inside a transform: there only the side before the
 * start of what is around the row is out of reach, whatever the direction of the item itself.
 */
const away = (rtl: boolean) => ({
  position: "fixed",
  visibility: "hidden",
  top: "0",
  left: rtl ? "auto" : "-99999px",
  right: rtl ? "-99999px" : "auto",
});

const isSame = (a: ReadonlySet<number>, b: ReadonlySet<number>) =>
  a.size === b.size && [...a].every((index) => b.has(index));

/** The places from the first to go to the last. */
function leavingOrder(
  count: number,
  direction: NonNullable<UseOverflowItemsOptions["direction"]>,
  ranks: readonly number[],
): number[] {
  const order = Array.from({ length: count }, (_, index) => index);
  if (direction === "end") order.reverse();
  // The first and the last wait until all between them have gone.
  if (direction === "middle") {
    const ends = [...order.splice(0, 1), ...order.splice(-1)];
    order.push(...ends);
  }
  return order
    .filter((index) => ranks[index] !== Infinity)
    .sort((a, b) => (ranks[a] ?? 0) - (ranks[b] ?? 0));
}

/** An element's border box as laid out, whatever scales it, or its inside. `undefined` when it isn't laid out. */
function widthOf(element: Element, inside = false): number | undefined {
  const style = getComputedStyle(element);
  if (!style.width.endsWith("px")) return undefined;
  const edges = [
    style.paddingLeft,
    style.paddingRight,
    style.borderLeftWidth,
    style.borderRightWidth,
  ].reduce((sum, edge) => sum + (Number.parseFloat(edge) || 0), 0);
  const isBorderBox = style.boxSizing === "border-box";
  const width = Number.parseFloat(style.width);
  if (inside) return isBorderBox ? width - edges : width;
  return isBorderBox ? width : width + edges;
}

const holdsFocus = (element: Element | undefined) =>
  element?.contains(element.ownerDocument.activeElement) ?? false;

/** Focuses an element, or the first thing in it that takes the focus. */
function focusIn(element: HTMLElement): void {
  const inside = element.querySelectorAll<HTMLElement>("a[href],button,input,select,[tabindex]");
  for (const target of [element, ...inside]) {
    target.focus({ preventScroll: true });
    if (holdsFocus(element)) return;
  }
}

/** The elements of one row, and what is done to them outside of React. */
function createRow(measureSoon: () => void) {
  const items = new Map<number, HTMLElement>();
  const refs = new Map<number, RefCallback<HTMLElement>>();
  /** What was in the style of a hidden element before. */
  const before = new Map<HTMLElement, [name: string, value: string][]>();
  let observer: ResizeObserver | undefined;

  const watch = (element: HTMLElement) => {
    if (typeof ResizeObserver !== "undefined") observer ??= new ResizeObserver(row.changed);
    observer?.observe(element);
  };
  const setHidden = (element: HTMLElement, hidden: boolean) => {
    const kept = before.get(element);
    if (hidden === (kept !== undefined)) return;
    element.toggleAttribute("inert", hidden);
    if (kept) {
      before.delete(element);
      for (const [name, value] of kept) element.style.setProperty(name, value);
      return;
    }
    const { style } = element;
    const around = row.box?.parentElement;
    const styles = Object.entries(away(!!around && getComputedStyle(around).direction === "rtl"));
    before.set(
      element,
      styles.map(([name]) => [name, style.getPropertyValue(name)]),
    );
    for (const [name, value] of styles) style.setProperty(name, value);
  };
  const forget = (element: HTMLElement | undefined) => {
    if (!element) return;
    observer?.unobserve(element);
    setHidden(element, false);
  };

  const row = {
    items,
    setHidden,
    isHidden: (element: HTMLElement) => before.has(element),
    box: undefined as HTMLElement | undefined,
    more: undefined as HTMLElement | undefined,
    /**
     * Set when something came, went or changed its size since the last measure, and when that gave a
     * new answer.
     */
    stale: true,
    /** How many new answers there were in a row. */
    turns: 0,
    frame: 0,
    changed() {
      row.stale = true;
      row.frame ||= requestAnimationFrame(measureSoon);
    },
    ref: (element: HTMLElement | null) => {
      if (row.box) observer?.unobserve(row.box);
      row.box = element ?? undefined;
      if (element) {
        watch(element);
        row.changed();
      } else {
        cancelAnimationFrame(row.frame);
        row.frame = 0;
      }
    },
    moreRef: (element: HTMLElement | null) => {
      forget(row.more);
      row.more = element ?? undefined;
      if (element) watch(element);
      if (row.box) row.changed();
    },
    itemRef(index: number) {
      const known = refs.get(index);
      if (known) return known;
      const ref = (element: HTMLElement | null) => {
        forget(items.get(index));
        if (element) {
          items.set(index, element);
          watch(element);
        } else items.delete(index);
        if (row.box) row.changed();
      };
      refs.set(index, ref);
      return ref;
    },
  };
  return row;
}

/**
 * Finds out how many items of a row fit beside each other. Those that don't are hidden where they
 * stand and named in `hidden`, so that you can offer them in a menu.
 */
export function useOverflowItems({
  count,
  reserve,
  priority,
  direction = "end",
}: UseOverflowItemsOptions): UseOverflowItemsReturn {
  const [hidden, setHidden] = useState(none);
  const measure = useRef<(commit: (update: () => void) => void) => void>(() => {});
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const [row] = useState(() => createRow(() => measure.current(flushSync)));
  /** The width of the "more" button when it was last there. */
  const moreWidth = useRef(0);
  /** The sizes of the last measure, and how often they were met in a row. */
  const met = useRef({ sizes: "", times: 0 });
  /** What it gave a new answer to, since something else changed the sizes. */
  const past = useRef<string[]>([]);
  const focusMore = useRef(false);

  const ranks = Array.from({ length: count }, (_, index) => priority?.(index) ?? 0);
  const asked = [direction, reserve, ...ranks].join();
  const answered = useRef<string | undefined>(undefined);

  useBrowserLayoutEffect(() => {
    measure.current = (commit) => {
      cancelAnimationFrame(row.frame);
      row.frame = 0;
      const { box, items, more, turns } = row;
      row.turns = 0;
      if (!box) return;

      // All reading first, then all writing.
      const style = getComputedStyle(box);
      const room = widthOf(box, true);
      if (room === undefined) return;
      const gap = Number.parseFloat(style.columnGap) || 0;
      const widths = new Map<number, number>();
      for (const [index, item] of items) {
        if (index >= count) continue;
        const width = widthOf(item);
        if (width !== undefined) widths.set(index, width + gap);
        // Left out by the app's own CSS, it takes no room. Else the row stands in something hidden,
        // and the observer calls again when it shows.
        else if (getComputedStyle(item).display !== "none") return;
      }
      const sizes = [asked, room, gap, ...widths].join();
      if (!turns && sizes !== met.current.sizes) past.current = [];
      met.current = { sizes, times: sizes === met.current.sizes ? met.current.times + 1 : 0 };
      const now = (more && widthOf(more)) || moreWidth.current;
      // "+11" may be narrower than "+10", and each then asks for the other. When only the button goes
      // on changing, its widest holds.
      moreWidth.current = met.current.times > 2 ? Math.max(moreWidth.current, now) : now;
      answered.current = asked;

      // Each has its gap, but nothing follows the last. 0.1 for how browsers round.
      let used = -gap - 0.1;
      for (const width of widths.values()) used += width;
      const leaving = new Set<number>();
      if (used > room) {
        used += (reserve ?? moreWidth.current) + gap;
        for (const index of leavingOrder(count, direction, ranks)) {
          if (used <= room) break;
          const width = widths.get(index);
          if (width === undefined) continue;
          used -= width;
          leaving.add(index);
        }
      }
      // Some items are wider in the row than out of it: as wide as the row itself in a list that isn't
      // laid out in a line. They would come and go for ever, so where it has been before, none comes.
      const here = [asked, room, ...hidden].join();
      if (past.current.includes(here)) {
        for (const index of hidden) if ((ranks[index] ?? Infinity) !== Infinity) leaving.add(index);
      }
      const next = new Set([...leaving].sort((a, b) => a - b));
      // Hiding changes the sizes, so a new answer is looked at once more, before anybody sees it.
      row.stale = !isSame(hidden, next);
      if (row.stale) {
        past.current.push(here);
        row.turns = turns + 1;
      }

      const hadFocus = [...next].some((index) => holdsFocus(items.get(index)));
      const first = [...items].find(([index, item]) => row.isHidden(item) && !next.has(index))?.[1];
      const back = next.size === 0 && holdsFocus(more) ? first : undefined;
      for (const [index, item] of items) row.setHidden(item, next.has(index));
      if (more) row.setHidden(more, next.size === 0);
      if (back) focusIn(back);
      // Without a new answer no render follows, and a later one has nothing to do with this focus.
      focusMore.current = hadFocus && (row.stale || !!more);
      if (more) moveToMore();
      commit(() => setHidden((now) => (isSame(now, next) ? now : next)));
    };
    /** The button may only come with the next render. */
    const moveToMore = () => {
      if (focusMore.current && row.more) focusIn(row.more);
      focusMore.current = false;
    };

    moveToMore();
    if (!row.stale && answered.current === asked) return;
    // A button that names what is hidden grows with each item, and may push out the next. React gives
    // up on fifty of these in a row, so after each five it goes on in the next frame.
    if (!row.turns || row.turns % 5) measure.current((update) => update());
    else row.changed();
  });

  return {
    ref: row.ref,
    itemRef: row.itemRef,
    moreRef: row.moreRef,
    // The list may just have got shorter, and nobody should look for an item that is gone.
    hidden: useMemo(() => {
      const there = [...hidden].filter((index) => index < count);
      return there.length === hidden.size ? hidden : new Set(there);
    }, [hidden, count]),
  };
}
