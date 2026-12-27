"use client";

import { type RefObject, useCallback, useRef } from "react";
import { findScroller } from "../lib/scroll-range.js";
import { isFocusable, tabbableIn } from "../lib/tabbable.js";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export type FocusDirection = "up" | "down" | "left" | "right";

export interface UseSpatialFocusOptions {
  /** What the arrows reach in the area, as a selector. Default: all that Tab reaches. */
  selector?: string | undefined;
  /**
   * Called when nothing more stands in that direction, to go to another page or part. The arrow is taken
   * then, unless you return `false`, and the page scrolls with it as ever.
   */
  onLeave?: ((direction: FocusDirection) => unknown) | undefined;
  /** Whether the arrows move the focus. Default `true`. */
  enabled?: boolean | undefined;
}

const directions: ReadonlyMap<string, FocusDirection> = new Map([
  ["ArrowUp", "up"],
  ["ArrowDown", "down"],
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
]);

/** Controls with a use for all four arrows. */
const keepers = [
  "input:not([type=button],[type=checkbox],[type=color],[type=file],[type=image],[type=reset],[type=submit])",
  "select",
  "textarea",
  "[contenteditable]:not([contenteditable=false])",
  ...["grid", "menu", "menubar", "radiogroup", "slider", "spinbutton", "tree", "treegrid"].map(
    (role) => `[role=${role}]`,
  ),
].join();

/** Up and down do nothing in a line of text, and a remote control has no other way out. */
const lines =
  "input:is(:not([type]),[type=text],[type=search],[type=email],[type=password],[type=tel],[type=url]):not([list],[role])";

/** What lies in a row or a column, and has a use for the arrows along it alone. */
const rows =
  "[role=tablist]:not([aria-orientation=vertical]),[role=listbox][aria-orientation=horizontal]";
const columns =
  "[role=listbox]:not([aria-orientation=horizontal]),[role=tablist][aria-orientation=vertical]";

/** The four edges of something, in the view. */
type Edges = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

const everywhere: Edges = {
  left: Number.NEGATIVE_INFINITY,
  right: Number.POSITIVE_INFINITY,
  top: Number.NEGATIVE_INFINITY,
  bottom: Number.POSITIVE_INFINITY,
};

/** What of a box can be seen in a frame. One outside of it has no size. */
function cut(box: Edges, frame: Edges): Edges {
  const x = (at: number) => Math.min(Math.max(at, frame.left), frame.right);
  const y = (at: number) => Math.min(Math.max(at, frame.top), frame.bottom);
  return { left: x(box.left), right: x(box.right), top: y(box.top), bottom: y(box.bottom) };
}

/** A box as one direction sees it: along the way of the arrow, and across it. */
interface Span {
  /** The edge that is reached first, and the one that is left last. Both grow along the way. */
  near: number;
  far: number;
  start: number;
  end: number;
}

function spanOf({ left, right, top, bottom }: Edges, direction: FocusDirection): Span {
  if (direction === "right") return { near: left, far: right, start: top, end: bottom };
  if (direction === "left") return { near: -right, far: -left, start: top, end: bottom };
  if (direction === "down") return { near: top, far: bottom, start: left, end: right };
  return { near: -bottom, far: -top, start: left, end: right };
}

/** How far `at` lies outside of a span, across the way. */
const outside = (at: number, { start, end }: Span) => Math.max(start - at, at - end, 0);

/** Something the arrows can reach. */
interface Stop {
  element: HTMLElement;
  box: Edges;
  /** Not when a box that scrolls has it, and shows something else just now. */
  isSeen: boolean;
}

/** Where the elements stand for somebody who looks at `at`. */
function stopsOf(elements: readonly HTMLElement[], at: Element): Stop[] {
  const frames = new Map<Element, Edges>();
  const frameOf = (box: Element | null): Edges => {
    // Of a box that holds the present one too, all counts: it scrolls along.
    if (!box || (box !== at && box.contains(at))) return everywhere;
    const known = frames.get(box);
    if (known) return known;
    const outer = frameOf(box.parentElement);
    const isWhole = /^(visible)?$/.test(getComputedStyle(box).overflow);
    const frame = isWhole ? outer : cut(box.getBoundingClientRect(), outer);
    frames.set(box, frame);
    return frame;
  };
  const stops = elements.flatMap((element) => {
    const rect = element.getBoundingClientRect();
    // What has no size isn't there.
    if (rect.width === 0 || rect.height === 0) return [];
    const frame = frameOf(element.parentElement);
    const box = cut(rect, frame);
    const isSeen = box.right - box.left > 1 && box.bottom - box.top > 1;
    // What has been scrolled away is somewhere in its box, and never beside it, as its place says.
    return [{ element, box: isSeen ? box : frame, isSeen }];
  });
  // A box that scrolls may take the focus too. It is no stop as long as one in it can be reached.
  return stops.filter(({ element }, i) => {
    let holds = false;
    for (let after = i + 1; !holds && element.contains(stops[after]?.element ?? null); after += 1) {
      holds = stops[after]?.isSeen === true;
    }
    return !holds || !/auto|scroll/.test(getComputedStyle(element).overflow);
  });
}

/**
 * The nearest that begins where the present one ends. One that can be seen goes before all others, then one
 * in the same row or column, and of several beside one another the one at `middle`.
 */
function nextOf(
  stops: readonly Stop[],
  from: Span,
  direction: FocusDirection,
  middle: number,
): HTMLElement | undefined {
  let best: { element: HTMLElement; score: readonly number[] } | undefined;
  for (const { element, box, isSeen } of stops) {
    const span = spanOf(box, direction);
    // A browser may round.
    if (span.near < from.far - 1) continue;
    const along = Math.max(0, Math.round(span.near - from.far));
    const across = Math.max(span.start - from.end, from.start - span.end);
    const score = [
      isSeen ? 0 : 1,
      ...(across < 0 ? [0, along, outside(middle, span)] : [1, along + 3 * across, 0]),
    ];
    const differs = score.findIndex((part, i) => part !== best?.score[i]);
    if (!best || (score[differs] ?? 0) < (best.score[differs] ?? 0)) best = { element, score };
  }
  return best?.element;
}

/** Whether an element has more to show in a direction, so that the browser scrolls it with the arrow. */
function scrolls(element: Element, direction: FocusDirection): boolean {
  const { overflowX, overflowY, direction: writing } = getComputedStyle(element);
  const isVertical = direction === "up" || direction === "down";
  if (!/auto|scroll/.test(isVertical ? overflowY : overflowX)) return false;
  const all = isVertical
    ? element.scrollHeight - element.clientHeight
    : element.scrollWidth - element.clientWidth;
  // From right to left it is counted down from 0.
  const gone = isVertical ? element.scrollTop : element.scrollLeft + (writing === "rtl" ? all : 0);
  return (direction === "up" || direction === "left" ? gone : all - gone) > 1;
}

/**
 * Moves the focus with the four arrows to what stands next in that direction, for pages that are used
 * with a remote control or a few keys: on a television, in a kiosk, on a board.
 *
 * It measures at each press, so tiles may move, come and go. What a box that scrolls still has to show comes
 * before what stands beside the box. Fields, sliders, menus and all else that needs the arrows keeps them,
 * and Tab works as ever.
 */
export function useSpatialFocus(
  ref: RefObject<HTMLElement | null>,
  { selector, onLeave, enabled = true }: UseSpatialFocusOptions = {},
): void {
  /** Where a run up and down, or to and fro, has begun: it comes back to the tile that it came from. */
  const run = useRef<{ at: Element; isVertical: boolean; middle: number } | null>(null);
  /** What had the focus at the last key, and where it stood. */
  const last = useRef<{ at: Element; box: DOMRect } | null>(null);

  const answer = useStableCallback((event: KeyboardEvent, area: HTMLElement) => {
    const at = (area.getRootNode() as Document | ShadowRoot).activeElement;
    const isInside = at !== null && at !== area && area.contains(at);
    const isNowhere = !at || at === area.ownerDocument.body;
    const place = last.current;
    // At every key, as the next one may take it away.
    if (isInside) last.current = { at, box: at.getBoundingClientRect() };
    else if (!isNowhere) last.current = null;

    const direction = directions.get(event.key);
    if (!direction || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
    if (event.defaultPrevented || event.isComposing) return;
    const stops = () =>
      selector
        ? [...area.querySelectorAll<HTMLElement>(selector)].filter(isFocusable)
        : tabbableIn(area);
    const go = (to: HTMLElement) => {
      event.preventDefault();
      to.focus({ preventScroll: true });
      to.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      last.current = { at: to, box: to.getBoundingClientRect() };
    };

    if (!isInside) {
      // It has gone with the focus, and a remote control has no way back into the area.
      if (!isNowhere || !place || isFocusable(place.at)) return;
      const far = (element: Element) => {
        const { left, top } = element.getBoundingClientRect();
        return Math.hypot(left - place.box.left, top - place.box.top);
      };
      const [nearest] = stops().sort((a, b) => far(a) - far(b));
      if (nearest) go(nearest);
      return;
    }
    const isVertical = direction === "up" || direction === "down";
    if (at.closest(keepers) && !(isVertical && at.matches(lines))) return;
    if (at.closest(isVertical ? columns : rows)) return;

    const from = spanOf(at.getBoundingClientRect(), direction);
    const now = run.current;
    const middle =
      now?.at === at && now.isVertical === isVertical ? now.middle : (from.start + from.end) / 2;
    const all = stopsOf(stops(), at);
    const pick = (is: (stop: Stop) => boolean, start = from) =>
      nextOf(all.filter(is), start, direction, middle);
    // First what it holds itself and shows, from the edge on that the arrow comes to first.
    let next = pick(({ element, isSeen }) => isSeen && element !== at && at.contains(element), {
      ...from,
      far: from.near,
    });
    if (!next && scrolls(at, direction)) return;
    // Then the boxes round it that scroll, from the inside out: they may have more than they show.
    const axis = isVertical ? "y" : "x";
    let box = findScroller(at, axis);
    while (!next && box && area.contains(box)) {
      const around = box;
      next = pick(({ element }) => around.contains(element));
      box = findScroller(box, axis);
    }
    next ??= pick(() => true);
    if (!next) {
      if (onLeave && onLeave(direction) !== false) event.preventDefault();
      return;
    }
    go(next);
    run.current = { at: next, isVertical, middle };
  });

  const attach = useCallback(
    (area: HTMLElement) => {
      if (!enabled) return;
      const onKeyDown = (event: KeyboardEvent) => answer(event, area);
      // On the document, as React's own handlers run only after those of the area: a button that opens a
      // menu with an arrow has to come first.
      const page = area.ownerDocument;
      page.addEventListener("keydown", onKeyDown);
      return () => page.removeEventListener("keydown", onKeyDown);
    },
    [enabled, answer],
  );
  useAttach(ref, attach);
}
