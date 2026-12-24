"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useState,
} from "react";
import { flushSync } from "react-dom";

export interface VirtualRowsOptions {
  /** How many rows the list has. */
  count: number;
  /** A key for the row at an index: the same row, the same key, wherever it moves to. */
  getKey: (index: number) => string | number;
  /**
   * The height of a row that hasn't been drawn yet, in px, or a function that says it for each row.
   * The nearer the truth, the steadier the scrollbar.
   */
  estimate: number | ((index: number) => number);
  /** The element that scrolls, or `"page"` when the page itself does. */
  scroller: RefObject<HTMLElement | null> | "page";
  /** Rows drawn above and below those on screen. Default `6`. */
  overscan?: number | undefined;
  /** Rows drawn on a server, and until the browser has measured the scroller. Default `20`. */
  initialCount?: number | undefined;
  /** Rows that stay in the page even off screen, such as the one with the focus. */
  keep?: readonly number[] | undefined;
  /**
   * `"end"` starts at the last row, and follows new rows for as long as the list is scrolled to its
   * end. Default `"start"`.
   */
  anchor?: "start" | "end" | undefined;
}

export interface VirtualRow {
  index: number;
  key: string | number;
  /** Where the row begins, in px from the top of the list. An estimate until the rows above are measured. */
  start: number;
  /** Space to leave between this row and the one drawn before it, in px. Only a row beside one in `keep` has any. */
  gap: number;
  /** The row's `ref`. Without it the row's height isn't known, and the list doesn't move. */
  measure: (element: Element | null) => void;
}

export interface VirtualRows {
  /** The rows to draw, in order. */
  items: VirtualRow[];
  /** Space to leave above the first of them, in px. */
  before: number;
  /** Space to leave below the last, in px. */
  after: number;
  /** Scrolls to a row at once, also to one that has never been drawn. */
  scrollToIndex: (
    index: number,
    options?: { align?: "start" | "center" | "end" | "nearest" | undefined },
  ) => void;
  /** `true` while the end of the list is in view. */
  atEnd: boolean;
}

type Align = "start" | "center" | "end" | "nearest";

/** What is known of one row, by its key. */
interface Known {
  measure: (element: Element | null) => void;
  element?: Element | undefined;
  /** The element the observer watches. */
  watched?: Element | undefined;
  size?: number | undefined;
  /** The estimate that was given when it was measured. Another one means that rows look different now. */
  under?: number | undefined;
}

/** Every row's place. `starts` has one more than `keys`: the end of the last row. */
interface Layout {
  keys: (string | number)[];
  starts: number[];
  estimate: number | undefined;
}

/** What one render draws. */
interface Drawing {
  layout: Layout;
  /** The rows near the view, without those in `keep`. `to` is the first one after them. */
  from: number;
  to: number;
  /** How far the page's pixels are behind the list's. */
  shift: number;
  /** By how much the view and `shift` have to move for it, when the rows above changed. */
  topBy: number;
  shiftBy: number;
  items: VirtualRow[];
  before: number;
  after: number;
  atEnd: boolean;
}

/** The scroller as it is right now. */
interface View {
  scroll: number;
  height: number;
  /** Where the view begins in the list as the page has it. */
  place: number;
  /** The part of the view that can be on screen, when the scroller is taller than the window. */
  clip: readonly [number, number];
}

/**
 * Browsers stop at 16 to 33 million px. A longer list gets this height: its first and last `edge` px
 * scroll as they are, and the scrollbar moves faster between them.
 */
const tallest = 15_000_000;
const edge = 1_000_000;
/** This near the end, in px, counts as there: scroll positions are rounded. */
const nearEnd = 8;
/** With more than this of something else above the first row, in px, new rows in front may push. */
const headroom = 64;
const printed = 2000;
/** React gives up after 50 renders in a row without a paint. */
const patience = 25;

const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));
const totalOf = ({ starts }: Layout) => starts[starts.length - 1] ?? 0;

/** The row at `y` px from the top of the list: the first or last one when `y` is outside it. */
function rowAt({ starts }: Layout, y: number): number {
  let low = 0;
  let high = Math.max(0, starts.length - 2);
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if ((starts[middle] ?? 0) <= y) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** From a place in a list `a` px tall to the same place when it is `b` px tall. The edges keep their scale. */
function rescale(y: number, a: number, b: number): number {
  if (a === b || y <= edge) return y;
  if (y >= a - edge) return b - (a - y);
  return edge + ((y - edge) * (b - 2 * edge)) / (a - 2 * edge);
}

function heightOf(element: Element): number {
  const { height } = element.getBoundingClientRect();
  const { offsetHeight = height } = element as HTMLElement;
  // Exact to a fraction, but for a row in something that is being scaled, as a dialog that opens.
  return Math.abs(height - offsetHeight) < 1 ? height : offsetHeight;
}

/** How far an element is below the top of its scroller's content, whatever is being scaled around them. */
function depthOf(element: Element, scroller: HTMLElement): number {
  let y = 0;
  for (let at = element as HTMLElement; ; ) {
    y += at.offsetTop;
    const parent = at.offsetParent as HTMLElement | null;
    if (parent === scroller) return y;
    if (!parent || parent.contains(scroller)) return y - scroller.offsetTop - scroller.clientTop;
    y += parent.clientTop;
    at = parent;
  }
}

/** The part that outlives a render: what was measured, and where the view is. */
function createRows(render: () => void) {
  const rows = new Map<string | number, Known>();
  let options: VirtualRowsOptions | undefined;
  let drawing: Drawing | undefined;
  let scroller: Element | null = null;
  /** The last one there was. */
  let former: Element | null = null;
  let observer: ResizeObserver | undefined;

  let seen = false; // Whether the view was read since there are rows.
  let printing = false;
  let top = 0;
  let shift = 0;
  let scroll = 0;
  let height = 0;
  let clip: View["clip"] = [0, 0];
  let atEnd = false;
  let tail = 0; // What the scroller shows below the last row at its end, such as its padding.
  /** Where to go, as heights turn out on the way. `"bottom"` is as far as the scroller goes. */
  let target: { index: number; align: Align } | "bottom" | undefined;
  let chain = 0;
  let frame = 0;

  const knownOf = (key: string | number): Known => {
    let known = rows.get(key);
    if (!known) {
      const made: Known = {
        measure(element) {
          if (!element && made.watched) {
            observer?.unobserve(made.watched);
            made.watched = undefined;
          }
          made.element = element ?? undefined;
          // A dialog brings the list into the page without a render of the hook's component, so no
          // effect of ours has seen this row. By then the scroller's own ref is set as well.
          if (element) queueMicrotask(() => made.element && !made.watched && arrive());
        },
      };
      known = made;
      rows.set(key, made);
    }
    return known;
  };

  // ---- For a render. Nothing here changes what is remembered: React may throw a render away.

  function arrange({ count, getKey, estimate }: VirtualRowsOptions, anew: boolean): Layout {
    const fixed = typeof estimate === "number" ? estimate : undefined;
    const old = drawing?.layout;
    const length = old?.keys.length ?? 0;
    // A look at the ends and at the drawn rows is enough: a change elsewhere is met when it is drawn.
    const grown =
      !anew &&
      old !== undefined &&
      length > 0 &&
      count >= length &&
      old.estimate === fixed &&
      [0, length - 1, ...(drawing?.items ?? []).map(({ index }) => index)].every(
        (index) => getKey(index) === old.keys[index],
      );
    if (grown && count === length) return old;
    const keys = grown ? old.keys.slice() : [];
    const starts = grown ? old.starts.slice() : [0];
    let end = starts[keys.length] ?? 0;
    for (let index = keys.length; index < count; index += 1) {
      const key = getKey(index);
      const known = rows.get(key);
      const size = known?.under === fixed ? known?.size : undefined;
      end += size ?? fixed ?? (estimate as (index: number) => number)(index);
      keys.push(key);
      starts.push(end);
    }
    return { keys, starts, estimate: fixed };
  }

  /** Where the view has to begin in a new layout, so that what is read stays where it is. */
  function relocate(layout: Layout, anchor: VirtualRowsOptions["anchor"]): number {
    const old = drawing?.layout;
    if (!seen || !old || !drawing || layout === old) return top;
    if (anchor === "end" && atEnd) return totalOf(layout) + tail - height;
    if (top < -headroom) return top;
    // The first row in view that is still there.
    for (let index = rowAt(old, top); index < drawing.to; index += 1) {
      const key = old.keys[index];
      if (key === undefined) break;
      const guess = index + layout.keys.length - old.keys.length;
      const now =
        layout.keys[guess] === key
          ? guess
          : layout.keys[index] === key
            ? index
            : layout.keys.indexOf(key);
      if (now >= 0) return (layout.starts[now] ?? 0) + top - (old.starts[index] ?? 0);
    }
    return top;
  }

  function range(
    layout: Layout,
    from: number,
    { overscan = 6, initialCount = 20, anchor }: VirtualRowsOptions,
  ): [number, number] {
    const count = layout.keys.length;
    if (printing) return [0, Math.min(count, printed)];
    if (!seen) {
      const some = Math.min(count, initialCount);
      return anchor === "end" ? [count - some, count] : [0, some];
    }
    return [
      Math.max(0, rowAt(layout, from + clip[0]) - overscan),
      Math.min(count, rowAt(layout, from + clip[1]) + 1 + overscan),
    ];
  }

  function shiftFor(layout: Layout, from: number): number {
    const total = totalOf(layout);
    if (total <= tallest) return 0;
    const place = from - shift;
    if (place >= edge && place <= tallest - edge) return shift;
    // At an edge the scales have to agree, or the last row is out of reach.
    const right = rescale(place, tallest, total) - place;
    return Math.abs(right - shift) > 1 ? from - rescale(from, total, tallest) : shift;
  }

  function draw(next: VirtualRowsOptions): Drawing {
    let layout = arrange(next, false);
    let from = relocate(layout, next.anchor);
    let [first, last] = range(layout, from, next);
    for (let index = first; index < last; index += 1) {
      if (next.getKey(index) === layout.keys[index]) continue;
      layout = arrange(next, true);
      from = relocate(layout, next.anchor);
      [first, last] = range(layout, from, next);
      break;
    }

    const { keys, starts } = layout;
    const total = totalOf(layout);
    const nextShift = shiftFor(layout, from);
    const indexes = new Set<number>();
    if (!printing) for (const index of next.keep ?? []) if (index in keys) indexes.add(index);
    for (let index = first; index < last; index += 1) indexes.add(index);

    const page = Math.min(total, tallest);
    let before = 0;
    let end = 0;
    const items = [...indexes]
      .sort((a, b) => a - b)
      .map((index, i): VirtualRow => {
        const key = keys[index] ?? index;
        const start = starts[index] ?? 0;
        const size = (starts[index + 1] ?? 0) - start;
        let place = start - nextShift;
        if (index < first) {
          place = Math.min(rescale(start, total, page), (starts[first] ?? 0) - nextShift - size);
        } else if (index >= last) place = rescale(start, total, page);
        place = Math.max(place, end);
        const gap = place - end;
        end = place + size;
        if (i === 0) before = gap;
        return { index, key, start: place, gap: i === 0 ? 0 : gap, measure: knownOf(key).measure };
      });
    return {
      layout,
      from: first,
      to: last,
      shift: nextShift,
      // Not where to: somebody may scroll before React has drawn this.
      topBy: from - top,
      shiftBy: nextShift - shift,
      items,
      before,
      after: printing ? 0 : Math.max(0, page - end),
      atEnd: seen ? atEnd : next.anchor === "end",
    };
  }

  // ---- In the page.

  /** Reads the scroller. `undefined` while the list or the scroller isn't shown, or nothing is measured. */
  function look(): View | undefined {
    const [first] = drawing?.items ?? [];
    const element = first && rows.get(first.key)?.element;
    if (!drawing || !scroller || !element?.getClientRects().length) return undefined;
    const page = options?.scroller === "page";
    const box = scroller.getBoundingClientRect();
    const y = page ? 0 : box.top + scroller.clientTop;
    // Whole pixels, so only for a box in something that is being scaled, as a dialog that opens.
    const scaled = !page && Math.abs(box.height - (scroller as HTMLElement).offsetHeight) >= 1;
    const tall = scroller.clientHeight;
    if (!tall) return undefined;
    const { innerHeight } = window;
    return {
      scroll: scroller.scrollTop,
      height: tall,
      place:
        drawing.before +
        (scaled
          ? scroller.scrollTop - depthOf(element, scroller as HTMLElement)
          : y - element.getBoundingClientRect().top),
      // A box without a height of its own is as tall as its rows. Then the window is what limits them.
      clip: tall > innerHeight ? [clamp(-y, 0, tall), clamp(innerHeight - y, 0, tall)] : [0, tall],
    };
  }

  /** Remembers where the view is. `wanted` is where it was sent, which the browser rounds. */
  function remember(view: View, wanted?: { scroll: number; top: number }): void {
    if (!drawing) return;
    const total = totalOf(drawing.layout);
    if (total > tallest && Math.abs(view.place - (top - shift)) > 2 * view.height) {
      shift = rescale(view.place, tallest, total) - view.place;
    }
    ({ scroll, height, clip } = view);
    top = view.place + shift;
    // Else a list that takes a thousand rows in front creeps away by a thousand roundings.
    if (wanted && Math.abs(wanted.top - top) < 1 && Math.abs(wanted.scroll - scroll) < 1) {
      ({ scroll, top } = wanted);
    }
    const past = top + height - total;
    atEnd = past >= -nearEnd;
    tail = Math.max(0, past);
  }

  /** Takes the heights of the drawn rows. Says whether one differs from what was thought. */
  function measure(): boolean {
    if (!drawing) return false;
    const { items, layout } = drawing;
    const { starts } = layout;
    const changes: { index: number; by: number }[] = [];
    for (const { index, key } of items) {
      const known = knownOf(key);
      const { element } = known;
      if (!element) continue;
      if (known.watched !== element) {
        if (known.watched) observer?.unobserve(known.watched);
        observer?.observe(element);
        known.watched = element;
      }
      known.size = heightOf(element);
      known.under = layout.estimate;
      const by = known.size - ((starts[index + 1] ?? 0) - (starts[index] ?? 0));
      if (Math.abs(by) > 0.01) changes.push({ index, by });
    }
    const [first] = changes;
    if (!first) return false;
    let next = 0;
    let moved = 0;
    for (let index = first.index; index < starts.length - 1; index += 1) {
      const change = changes[next];
      if (change?.index === index) {
        moved += change.by;
        next += 1;
      }
      starts[index + 1] = (starts[index + 1] ?? 0) + moved;
    }
    return true;
  }

  /** Where the view has to begin for the row that was asked for. */
  function topFor(asked: { index: number; align: Align }, view: View, layout: Layout): number {
    const index = clamp(asked.index, 0, layout.keys.length - 1);
    const start = layout.starts[index] ?? 0;
    const end = layout.starts[index + 1] ?? 0;
    // Room that the app keeps for a header or a bar that sticks, as for the browser's own scrolling.
    const style = getComputedStyle(scroller as Element);
    const above = Number.parseFloat(style.scrollPaddingTop) || 0;
    const below = Number.parseFloat(style.scrollPaddingBottom) || 0;
    if (asked.align === "nearest") {
      const now = view.place + shift;
      if (start - above >= now && end + below <= now + view.height) return now;
      const tooTall = end - start > view.height - above - below;
      // Settled once: heights that turn out different mustn't turn it round.
      asked.align = tooTall || start - above < now ? "start" : "end";
    }
    if (asked.align === "start") return start - above;
    if (asked.align === "end") return end + below - view.height;
    return (start + end - view.height - above + below) / 2;
  }

  const isStale = (): boolean => {
    if (!drawing || !options) return false;
    const [from, to] = range(drawing.layout, top, options);
    return (
      from !== drawing.from ||
      to !== drawing.to ||
      atEnd !== drawing.atEnd ||
      shiftFor(drawing.layout, top) !== drawing.shift
    );
  };

  /** Makes the page and the heights agree, and keeps what is read in its place. `moved` is by how much it went. */
  function settle(moved = 0): void {
    let view = printing ? undefined : look();
    if (!view || !drawing) return;
    const { layout } = drawing;
    const bottom = target === "bottom" ? scroller?.scrollHeight : undefined;
    const held = rowAt(layout, top);
    const was = layout.starts[held] ?? 0;
    const changed = measure();
    const follows = options?.anchor === "end";
    if (!seen) {
      seen = true;
      if (follows) {
        atEnd = true;
        // A box goes all the way down, past its padding. A page may have much more below the list.
        tail = options?.scroller === "page" ? 0 : view.height;
      } else remember(view);
    }

    const total = totalOf(layout);
    let to: number | undefined;
    let wanted: { scroll: number; top: number } | undefined;
    if (bottom) to = bottom - view.height;
    else if (target || (follows && atEnd)) {
      const next =
        typeof target === "object" ? topFor(target, view, layout) : total + tail - view.height;
      const near = total <= tallest || Math.abs(next - top) < 2 * view.height;
      to = view.scroll + (near ? next - shift : rescale(next, total, tallest)) - view.place;
    } else {
      const by = moved + (layout.starts[held] ?? 0) - was;
      if (by) {
        // From the last known position: the browser may have cut the present one short already.
        to = scroll + by;
        wanted = { scroll: to, top: top + by - moved };
      }
    }
    if (to !== undefined && Math.abs(to - view.scroll) > 0.5) {
      // "instant", or a page with smooth scrolling would show the way there.
      scroller?.scrollTo({ top: to, behavior: "instant" });
      view = look() ?? view;
    }
    remember(view, wanted);

    if (changed || isStale()) {
      chain += 1;
      if (chain < patience) render();
      else {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          chain = 0;
          render();
        });
      }
    } else {
      chain = 0;
      if (target === "bottom" || (target && target.index < layout.keys.length)) target = undefined;
    }
  }

  const onScroll = (event: Event) => {
    const { target: where } = event;
    // Any scroller around the list moves it. One beside it doesn't.
    if (where !== document && !(where instanceof Node && where.contains(scroller))) return;
    const view = printing ? undefined : look();
    if (!view || !seen) return;
    if (Math.abs(view.scroll - scroll) > 1) target = undefined;
    remember(view);
    if (!isStale()) return;
    // The row that was asked for comes with the app's next render. One right now would be without it.
    if (typeof target === "object" && target.index >= (drawing?.layout.keys.length ?? 0)) {
      render();
      return;
    }
    // Down there by the old heights. The new rows may push the end further away.
    if (
      !target &&
      view.scroll > 0 &&
      view.scroll + view.height >= (scroller?.scrollHeight ?? 0) - 1
    ) {
      target = "bottom";
    }
    // In this frame: a render later would show the empty space first.
    flushSync(render);
  };
  /** Browsers glide to where the end was when the key went down, and stop when a row above moves the list. */
  const onKeyDown = (event: KeyboardEvent) => {
    const { key, target: from } = event;
    const mine =
      from === scroller ||
      (from === document.body && options?.scroller === "page") ||
      (from instanceof HTMLElement &&
        drawing?.items.some(({ key }) => rows.get(key)?.element?.contains(from)) &&
        !from.isContentEditable &&
        !/^(?:INPUT|TEXTAREA|SELECT)$/.test(from.tagName));
    if (!mine || event.defaultPrevented || event.shiftKey || event.altKey) return;
    if ((key !== "Home" && key !== "End") || printing || !look()) return;
    event.preventDefault();
    if (key === "Home") scroller?.scrollTo({ top: 0, behavior: "instant" });
    else {
      target = "bottom";
      settle();
    }
  };
  const onResize = () => settle();
  const onPrint = ({ type }: Event) => {
    const back = scroll;
    printing = type === "beforeprint";
    flushSync(render);
    if (printing) return;
    // The printed list can be shorter, and then the browser has cut the way down short.
    scroller?.scrollTo({ top: back, behavior: "instant" });
    settle();
  };

  function detach(): void {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    observer = undefined;
    for (const known of rows.values()) known.watched = undefined;
    scroller?.removeEventListener("scroll", onScroll);
    window.removeEventListener("scroll", onScroll, { capture: true });
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("beforeprint", onPrint);
    window.removeEventListener("afterprint", onPrint);
    scroller = null;
  }

  function attach(next: Element | null): void {
    if (next === scroller || typeof ResizeObserver === "undefined") return;
    detach();
    scroller = next;
    if (!next) return;
    // Another element, as in a dialog that opens again, begins where a new list does.
    if (former && former !== next) {
      seen = false;
      top = shift = scroll = 0;
    }
    former = next;
    observer = new ResizeObserver(onResize);
    if (options?.scroller !== "page") {
      observer.observe(next);
      // Its own as well: from inside a shadow root the window hears nothing.
      next.addEventListener("scroll", onScroll, { passive: true });
    }
    // Up here, so that the app's own handlers come first and can keep a key to themselves.
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("beforeprint", onPrint);
    window.addEventListener("afterprint", onPrint);
  }

  const attachNow = (): void => {
    if (options)
      attach(options.scroller === "page" ? document.scrollingElement : options.scroller.current);
  };

  /** For rows that came into the page by themselves. */
  function arrive(): void {
    attachNow();
    claim();
    // Before the browser paints, since the rows may be those of another place.
    flushSync(() => settle());
  }

  /** Tells the browser's own scroll anchoring to leave the list to us: both would move it twice. */
  function claim(): void {
    const [first] = drawing?.items ?? [];
    const list = first && rows.get(first.key)?.element?.parentElement;
    list?.style.setProperty("overflow-anchor", "none");
  }

  return {
    draw,
    detach,
    commit(now: VirtualRowsOptions, drawn: Drawing): void {
      options = now;
      // StrictMode runs effects twice: the second time there is nothing left to move.
      const { topBy, shiftBy } = drawn === drawing ? { topBy: 0, shiftBy: 0 } : drawn;
      drawing = drawn;
      top += topBy;
      shift += shiftBy;
      attachNow();
      if (drawn.items.length === 0) seen = false;
      const { keys } = drawn.layout;
      // Asked for beside the state that adds the row, so it may only be here now. Or it doesn't exist.
      if (typeof target === "object" && keys.length > 0)
        target.index = Math.min(target.index, keys.length - 1);
      if (rows.size > 2 * keys.length + 1000) {
        const live = new Set(keys);
        for (const [key, { element }] of rows) if (!element && !live.has(key)) rows.delete(key);
      }
      claim();
      settle(seen ? topBy - shiftBy : 0);
    },
    scrollToIndex(index: number, align: Align): void {
      target = { index, align };
      settle();
    },
  };
}

/**
 * Works out which rows of a long list are near the view, so that only those are drawn. They stay in
 * the normal flow: leave `before` px above the first and `after` px below the last, as padding or as
 * empty elements, and give each row its `measure` as `ref`. So rows can have any height, and a real
 * table can use it.
 */
export function useVirtualRows(options: VirtualRowsOptions): VirtualRows {
  // React's compiler would keep the last drawing for as long as the options are the same.
  "use no memo";
  const [, render] = useReducer((count: number) => count + 1, 0);
  const [rows] = useState(() => createRows(render));
  const drawing = rows.draw(options);

  // After every render, because any may bring other rows, other heights or another scroller.
  useBrowserLayoutEffect(() => rows.commit(options, drawing));
  useBrowserLayoutEffect(() => rows.detach, [rows]);

  const scrollToIndex = useCallback<VirtualRows["scrollToIndex"]>(
    (index, { align = "start" } = {}) => rows.scrollToIndex(index, align),
    [rows],
  );
  const { items, before, after, atEnd } = drawing;
  return { items, before, after, scrollToIndex, atEnd };
}
