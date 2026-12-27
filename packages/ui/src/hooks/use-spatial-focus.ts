"use client";

import { type RefObject, useCallback, useRef } from "react";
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

/** Controls with a use for all four arrows, or for two of them and none for the others. */
const keepers = [
  "input:not([type=button],[type=checkbox],[type=color],[type=file],[type=image],[type=reset],[type=submit])",
  "select",
  "textarea",
  "[contenteditable]:not([contenteditable=false])",
  ...[
    "grid",
    "listbox",
    "menu",
    "menubar",
    "radiogroup",
    "slider",
    "spinbutton",
    "tablist",
    "tree",
    "treegrid",
  ].map((role) => `[role=${role}]`),
].join();

/** Up and down do nothing in a line of text, and a remote control has no other way out. */
const lines =
  "input:is(:not([type]),[type=text],[type=search],[type=email],[type=password],[type=tel],[type=url]):not([list],[role])";

/** A box as one direction sees it: along the way of the arrow, and across it. */
interface Span {
  /** The edge that is reached first, and the one that is left last. Both grow along the way. */
  near: number;
  far: number;
  start: number;
  end: number;
}

function spanOf(element: Element, direction: FocusDirection): Span {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  if (direction === "right") return { near: left, far: right, start: top, end: bottom };
  if (direction === "left") return { near: -right, far: -left, start: top, end: bottom };
  if (direction === "down") return { near: top, far: bottom, start: left, end: right };
  return { near: -bottom, far: -top, start: left, end: right };
}

/** How far `at` lies outside of a span, across the way. */
const outside = (at: number, { start, end }: Span) => Math.max(start - at, at - end, 0);

/**
 * The nearest that begins where the present one ends. One in the same row or column goes before all
 * others, and of several beside one another the one at `middle`.
 */
function nextOf(
  elements: Iterable<HTMLElement>,
  from: Span,
  direction: FocusDirection,
  middle: number,
): HTMLElement | undefined {
  let best: { element: HTMLElement; score: readonly number[] } | undefined;
  for (const element of elements) {
    const box = spanOf(element, direction);
    // A browser may round, and what has no size isn't there.
    if (box.near < from.far - 1 || box.near === box.far || box.start === box.end) continue;
    const along = Math.max(0, Math.round(box.near - from.far));
    const across = Math.max(box.start - from.end, from.start - box.end);
    const score = across < 0 ? [0, along, outside(middle, box)] : [1, along + 3 * across, 0];
    const differs = score.findIndex((part, i) => part !== best?.score[i]);
    if (!best || (score[differs] ?? 0) < (best.score[differs] ?? 0)) best = { element, score };
  }
  return best?.element;
}

/**
 * Moves the focus with the four arrows to what stands next in that direction, for pages that are used
 * with a remote control or a few keys: on a television, in a kiosk, on a board.
 *
 * It measures at each press, so tiles may move, come and go. Fields, sliders, lists and all else that
 * needs the arrows keeps them, and Tab works as ever.
 */
export function useSpatialFocus(
  ref: RefObject<HTMLElement | null>,
  { selector, onLeave, enabled = true }: UseSpatialFocusOptions = {},
): void {
  /** Where a run up and down, or to and fro, has begun: it comes back to the tile that it came from. */
  const run = useRef<{ at: Element; isVertical: boolean; middle: number } | null>(null);

  const answer = useStableCallback((event: KeyboardEvent, area: HTMLElement) => {
    const direction = directions.get(event.key);
    if (!direction || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
    if (event.defaultPrevented || event.isComposing) return;
    const at = (area.getRootNode() as Document | ShadowRoot).activeElement;
    if (!at || at === area || !area.contains(at)) return;
    const isVertical = direction === "up" || direction === "down";
    if (at.closest(keepers) && !(isVertical && at.matches(lines))) return;

    const from = spanOf(at, direction);
    const now = run.current;
    const middle =
      now?.at === at && now.isVertical === isVertical ? now.middle : (from.start + from.end) / 2;
    const all = selector
      ? [...area.querySelectorAll<HTMLElement>(selector)].filter(isFocusable)
      : tabbableIn(area);
    const next = nextOf(all, from, direction, middle);
    if (!next) {
      if (onLeave && onLeave(direction) !== false) event.preventDefault();
      return;
    }
    event.preventDefault();
    next.focus({ preventScroll: true });
    next.scrollIntoView?.({ block: "nearest", inline: "nearest" });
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
