"use client";

import { type RefObject, useCallback, useRef, useState } from "react";
import { type FindTextOptions, findText } from "../lib/find-text.js";
import { findScroller, pageOf } from "../lib/scroll-range.js";
import { useStore } from "../lib/use-store.js";
import { useAttach } from "./use-attach.js";

export interface UseTextFinderOptions
  extends Pick<FindTextOptions, "matchCase" | "matchAccents" | "wholeWords" | "locale" | "limit"> {
  /**
   * Whether the present place is brought into view: when the query changes, and by `next` and
   * `previous`. Default `true`.
   */
  scroll?: boolean | undefined;
}

export interface UseTextFinderReturn {
  /** How many places were found, `limit` at most. */
  count: number;
  /** Which of them is the present one, from 0. -1 while there is none. */
  index: number;
  /** Goes to the next place, and from the last one to the first. The same function in every render. */
  next: () => void;
  /** Goes to the place before, and from the first one to the last. The same function in every render. */
  previous: () => void;
  /** Whether the browser can mark the places. The rest works without. `false` on a server. */
  supported: boolean;
}

/** A piece of text without a break in it, and where its nodes begin and end in it. */
interface Run {
  text: string;
  parts: { node: Text; start: number; end: number }[];
}

/** What is known of an element: the block its text belongs to, and whether people see it. */
interface Place {
  block: Element;
  isOut: boolean;
  isDrawn: boolean;
}

const NOTHING = { count: 0, index: -1 };

/** So long is waited for more changes of the content, in ms. */
const WAIT = 100;

/** What holds text that nobody reads there: code, what a field began with, and words for old browsers. */
const NO_TEXT =
  "script, style, textarea, select, canvas, video, audio, object, iframe, progress, meter";

const canMark = () =>
  typeof CSS === "object" && "highlights" in CSS && typeof Highlight === "function";
const canMarkOnServer = () => false;
const never = () => () => {};

/**
 * The text of an element as people read it: in runs that end where a block does. So a word is found over
 * an <em> in the middle of it, but not from the end of one paragraph into the next.
 */
function runsOf(root: Element): Run[] {
  const known = new Map<Element, Place>();
  const about = (element: Element): Place => {
    const before = known.get(element);
    if (before) return before;
    const outer = element === root || !element.parentElement ? null : about(element.parentElement);
    const { display, contentVisibility } = getComputedStyle(element);
    const isOut = outer?.isOut === true || display === "none" || element.matches(NO_TEXT);
    const made = {
      block: outer && /^(inline|contents)?$/.test(display) ? outer.block : element,
      isOut,
      // The two hide what they hold and are drawn themselves, so they are asked for by name.
      isDrawn:
        !isOut &&
        contentVisibility !== "hidden" &&
        !element.matches("details:not([open])") &&
        // Also what stands in one of those. The second name is the one of older browsers.
        element.checkVisibility?.({ visibilityProperty: true, checkVisibilityCSS: true }) !== false,
    };
    known.set(element, made);
    return made;
  };

  const runs: Run[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let run: Run = { text: "", parts: [] };
  let around: Element | undefined;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (node.nodeType !== Node.TEXT_NODE) {
      if (node.nodeName === "BR") run.text += "\n";
      continue;
    }
    if (!parent) continue;
    const { block, isDrawn } = about(parent);
    if (!isDrawn) continue;
    if (around !== block) {
      around = block;
      run = { text: "", parts: [] };
      runs.push(run);
    }
    const { data } = node as Text;
    const start = run.text.length;
    run.text += data;
    run.parts.push({ node: node as Text, start, end: start + data.length });
  }
  return runs;
}

/** All places in an element, in order, `limit` at most. */
function placesIn(root: Element, query: string, options: FindTextOptions, limit: number): Range[] {
  const places: Range[] = [];
  for (const { text, parts } of runsOf(root)) {
    if (places.length >= limit) break;
    // The places come in order, so the nodes are gone through once.
    let at = 0;
    const found = { ...options, terms: "phrase", limit: limit - places.length } as const;
    for (const { start, end } of findText(text, query, found)) {
      const place = document.createRange();
      while ((parts[at]?.end ?? end) <= start) at += 1;
      const first = parts[at];
      while ((parts[at]?.end ?? end) < end) at += 1;
      const last = parts[at];
      if (!first || !last) break;
      place.setStart(first.node, start - first.start);
      place.setEnd(last.node, end - last.start);
      places.push(place);
    }
  }
  return places;
}

/** Test pages without a layout have no such thing on a Range. */
const rectOf = (place: Range): DOMRect | undefined => place.getBoundingClientRect?.();

/** The first place that isn't above what is in view of the element, or the first of all. */
function firstInView(places: readonly Range[], element: Element): number {
  let top = 0;
  for (let box: Element | null = element; box; box = findScroller(box, "y")) {
    top = Math.max(top, box.getBoundingClientRect().top);
  }
  const first = places.findIndex((place) => (rectOf(place)?.bottom ?? Infinity) > top);
  return Math.max(0, first);
}

/** Moves one box until a place is in the middle of it, if it isn't in view. */
function bring(place: Range, box: Element, isPage: boolean) {
  const rect = rectOf(place);
  if (!rect) return;
  const frame = isPage ? { top: 0, left: 0 } : box.getBoundingClientRect();
  const style = getComputedStyle(box);
  const room = (length: string) => Number.parseFloat(length) || 0;
  const way = (start: number, end: number, from: number, to: number) =>
    start < from || end > to ? (start + end - from - to) / 2 : 0;
  const top = frame.top + (isPage ? 0 : box.clientTop);
  const left = frame.left + (isPage ? 0 : box.clientLeft);
  const down = way(
    rect.top,
    rect.bottom,
    top + room(style.scrollPaddingTop),
    top + box.clientHeight - room(style.scrollPaddingBottom),
  );
  const aside = way(rect.left, rect.right, left, left + box.clientWidth);
  if (down || aside) box.scrollBy({ top: down, left: aside, behavior: "instant" });
}

/** Brings a place into view at once, as the browser's own search does: an element could be a whole page long. */
function reveal(place: Range) {
  const parent = place.startContainer.parentElement;
  if (!parent) return;
  const page = pageOf(parent);
  const boxes = new Set<Element>();
  if (/auto|scroll/.test(getComputedStyle(parent).overflow)) boxes.add(parent);
  for (const axis of ["x", "y"] as const) {
    let box = findScroller(parent, axis);
    for (; box; box = findScroller(box, axis)) boxes.add(box);
  }
  // From the inside out, or a box would be measured where it no longer stands.
  const inner = [...boxes].sort((a, b) => (a.contains(b) ? 1 : -1));
  for (const box of inner) if (box !== page) bring(place, box, false);
  bring(place, page, true);
}

let counter = 0;

/**
 * Marks for one component, by names of their own, or two on a page would take each other's away. Their
 * colours stand in a sheet that a script makes: a strict content policy would refuse a <style>.
 */
function createMarks(element: Element) {
  counter += 1;
  const { highlights } = CSS;
  const all = `glowyx-find-${counter}`;
  const now = `${all}-now`;
  const root = element.getRootNode() as Document | ShadowRoot;
  const sheet = new CSSStyleSheet();
  // A line under the present one: high contrast may give both the same colour.
  const rule = (name: string, what: string, fill: string, text: string) =>
    `::highlight(${name}){background-color:var(--glowyx-text-finder-${what}fill,${fill});color:var(--glowyx-text-finder-${what}text,${text})${what && ";text-decoration:underline"}}`;
  sheet.replaceSync(
    rule(all, "", "Mark", "MarkText") + rule(now, "now-", "Highlight", "HighlightText"),
  );
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];

  const set = (name: string, places: readonly Range[]) => {
    const highlight = new Highlight();
    for (const place of places) highlight.add(place);
    // The present one goes before what another finder has marked there.
    highlight.priority = name === now ? 1 : 0;
    highlights.set(name, highlight);
  };
  const clear = () => {
    highlights.delete(all);
    highlights.delete(now);
  };
  return {
    clear,
    show: (places: readonly Range[]) => {
      clear();
      set(all, places);
    },
    /** Marked once: the colour of a selection can be half clear, and nobody could read it over the other. */
    present: (place: Range) => {
      const others = highlights.get(all);
      for (const before of highlights.get(now) ?? []) others?.add(before);
      others?.delete(place);
      set(now, [place]);
    },
    remove: () => {
      clear();
      root.adoptedStyleSheets = root.adoptedStyleSheets.filter((each) => each !== sheet);
    },
  };
}

/**
 * Finds words in a part of the page and marks them without touching its elements, as Ctrl+F does. It says
 * how many places there are and which is the present one, goes from one to the next, and follows the
 * content when that changes.
 *
 * ```tsx
 * const { count, index, next, previous } = useTextFinder(ref, query);
 * ```
 */
export function useTextFinder(
  ref: RefObject<HTMLElement | null>,
  query: string,
  {
    matchCase = false,
    matchAccents = false,
    wholeWords = false,
    locale,
    limit = 1000,
    scroll = true,
  }: UseTextFinderOptions = {},
): UseTextFinderReturn {
  const supported = useStore(never, () => canMark(), canMarkOnServer);
  const [{ count, index }, setAnswer] = useState(NOTHING);
  const marks = useRef<ReturnType<typeof createMarks> | null>(null);
  const move = useRef<((step: 1 | -1) => void) | null>(null);
  /** What was searched last, and the place that was the present one. A Range moves along with its text. */
  const last = useRef<{ element: Element; search: string; place?: Range | undefined } | null>(null);

  useAttach(
    ref,
    useCallback((element: HTMLElement) => {
      if (!canMark()) return;
      marks.current = createMarks(element);
      return () => {
        marks.current?.remove();
        marks.current = null;
      };
    }, []),
  );

  const attach = useCallback(
    (element: HTMLElement) => {
      const isBlank = query.trim() === "";
      const search = isBlank
        ? ""
        : JSON.stringify([query, matchCase, matchAccents, wholeWords, locale, limit]);
      const before = last.current?.element === element ? last.current : null;
      if (before?.search !== search) last.current = { element, search };
      if (isBlank) return;

      let places: Range[] = [];
      let present = -1;
      let timer: ReturnType<typeof setTimeout> | undefined;

      const show = (at: number) => {
        present = at;
        const place = places[at];
        last.current = { element, search, place };
        if (place) marks.current?.present(place);
        const found = places.length;
        setAnswer((now) =>
          now.count === found && now.index === at ? now : { count: found, index: at },
        );
      };
      const find = () => {
        clearTimeout(timer);
        timer = undefined;
        const options = { matchCase, matchAccents, wholeWords, locale };
        places = placesIn(element, query, options, limit);
        if (places.length === 0) {
          marks.current?.clear();
          show(-1);
          return;
        }
        marks.current?.show(places);
        const old = last.current?.place;
        if (!old || !element.contains(old.startContainer)) {
          show(firstInView(places, element));
          return;
        }
        // The same place, or the next one when its text has gone.
        const same = places.findIndex(
          (place) => place.compareBoundaryPoints(Range.START_TO_START, old) >= 0,
        );
        show(same < 0 ? places.length - 1 : same);
      };

      find();
      // Not for a query that is there from the start: a page doesn't jump by itself as it opens.
      const place = places[present];
      if (scroll && place && before && before.search !== search) reveal(place);

      // One that waits isn't put off again, or a text that never rests would never be searched.
      const soon = () => {
        timer ??= setTimeout(find, WAIT);
      };
      // Something round it may have been closed, such as the panel of a tab.
      let isShown = element.getClientRects().length > 0;
      const sizes = new ResizeObserver(() => {
        if (element.getClientRects().length > 0 === isShown) return;
        isShown = !isShown;
        soon();
      });
      sizes.observe(element);
      const changes = new MutationObserver(soon);
      changes.observe(element, {
        childList: true,
        characterData: true,
        subtree: true,
        attributeFilter: ["class", "hidden", "open"],
      });

      move.current = (step) => {
        if (timer) find();
        if (places.length === 0) return;
        show((present + step + places.length) % places.length);
        const to = places[present];
        if (scroll && to) reveal(to);
      };

      return () => {
        clearTimeout(timer);
        changes.disconnect();
        sizes.disconnect();
        move.current = null;
        marks.current?.clear();
        setAnswer(NOTHING);
      };
    },
    [query, matchCase, matchAccents, wholeWords, locale, limit, scroll],
  );
  useAttach(ref, attach);

  const next = useCallback(() => move.current?.(1), []);
  const previous = useCallback(() => move.current?.(-1), []);

  return { count, index, next, previous, supported };
}
