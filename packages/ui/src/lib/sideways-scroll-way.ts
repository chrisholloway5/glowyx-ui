import { within } from "./effect-numbers.js";
import { findScroller, pageOf, placeInView, type Stretch } from "./scroll-range.js";

/** What a script reads off the page, in px. */
export interface SidewaysRoom {
  /** How high the window is, or the box that scrolls. */
  view: number;
  /** How much of it a bar at the top covers. */
  bar: number;
  /** The height of the row with its heading. */
  stage: number;
  /** How far from the start of the page the row stands. */
  from: number;
  /** How much page follows the section. */
  after: number;
  /** How much wider the row is than the room it has. */
  over: number;
  /** How far the row goes for each pixel of the page. */
  pace: number;
}

/** How the page moves the row, in px. */
export interface SidewaysWay {
  /** Where the row is held, from the top of the view. */
  top: number;
  /** The scroll position at which it begins to move. */
  start: number;
  /** How far the page scrolls until the end of the row. */
  length: number;
  /** The height of the section, with the way in it. */
  height: number;
}

/** Below this a held row leaves too little to read, as on a phone on its side. */
const LOWEST = 480;

/** How the page can move the row, or `null` where people have to swipe it. */
export function sidewaysWay(room: SidewaysRoom): SidewaysWay | null {
  const { view, bar, stage, from, after, over, pace } = room;
  const free = view - bar - stage;
  // A row that is higher than the view can't be scrolled down in while it is held.
  if (view < LOWEST || free < 0 || over <= 1) return null;
  // In the middle, or where it stands already when the page is at its start.
  const top = Math.max(bar, Math.min(bar + free / 2, from));
  const length = over / pace;
  // Where little follows, the page would be at its end before the row is.
  const lack = Math.max(0, view - top - stage - after);
  const [held, way] = [Math.round(top), Math.ceil(length)];
  return { top: held, start: from - held, length: way, height: Math.ceil(stage + way + lack) };
}

/** Whether what a server drew can get its way now without a jump that somebody sees. */
export function canBegin(
  { view, stage, from }: Pick<SidewaysRoom, "view" | "stage" | "from">,
  offset: number,
  scrolled: boolean,
): boolean {
  // What follows moves down, so it has to be out of sight.
  if (from + stage > view) return from + stage >= offset + view;
  // It is in sight when the page opens. The first turn of the wheel moves everything anyway.
  return scrolled && offset < view;
}

/** Where an item begins in the row and how long it is, in px. */
export interface Spot {
  start: number;
  size: number;
}

/** An item, and how far into it. */
export type Mark = [index: number, part: number];

/**
 * The item that people are at when the row has gone `share` of its way. That is not the one in the
 * middle, since the first and the last never get there: the place they look at goes along the row.
 */
export function markAt(spots: readonly Spot[], share: number, length: number): Mark {
  const at = share * length;
  let index = 0;
  spots.forEach(({ start }, i) => {
    if (start <= at) index = i;
  });
  const spot = spots[index];
  return [index, spot?.size ? (at - spot.start) / spot.size : 0];
}

/** The other way round: how far the row has to go for that place. */
export function shareAt(spots: readonly Spot[], [index, part]: Mark, length: number): number {
  const spot = spots[index];
  if (!spot || length <= 0) return 0;
  return Math.min(1, Math.max(0, (spot.start + part * spot.size) / length));
}

/** Whether something can be held in `element` while `scroller` scrolls, or the page without one. */
function canHold(element: Element, scroller: Element | null): boolean {
  const { body, documentElement } = element.ownerDocument;
  for (let box = element.parentElement; box && box !== scroller; box = box.parentElement) {
    if (box === documentElement) break;
    // The body's overflow is the page's, unless the html element has one too.
    if (box === body && getComputedStyle(documentElement).overflowY === "visible") break;
    if (/hidden|auto|scroll/.test(getComputedStyle(box).overflowY)) return false;
  }
  return true;
}

/** Whether an element is written from right to left. */
export const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

export interface SidewaysView {
  /** The element itself and the view, both from the same point. */
  box: Stretch;
  view: Stretch;
  offset: number;
  /** The box that scrolls, if it isn't the page. */
  scroller: Element | null;
  page: Element;
  /** How far from the start of the page the element stands. */
  from: number;
}

/** Where the way of the row stands now. `null` when it isn't drawn. */
export function viewOf(track: Element): SidewaysView | null {
  const scroller = findScroller(track, "y");
  const place = placeInView(track, scroller, "y");
  if (!place) return null;
  const { box, view, offset } = place;
  const page = scroller ?? pageOf(track);
  return { ...place, scroller, page, from: offset + box.start - view.start };
}

/** How much of its way the row has gone, from 0 to 1: by the page, or in `frame` where people swipe it. */
export function shareGone(
  way: SidewaysWay | null,
  offset: number,
  frame: Element | null,
  over: number,
): number {
  if (way) return within((offset - way.start) / way.length, 0, 1, 0);
  return over > 1 ? Math.min(1, Math.abs(frame?.scrollLeft ?? 0) / over) : 0;
}

/** The boxes of the row, from the outside in. */
export interface SidewaysBoxes {
  /** As high as the way is long. */
  track: HTMLElement;
  /** What is held on the screen. */
  stage: HTMLElement;
  /** What cuts the row off. */
  frame: HTMLElement;
  list: HTMLElement;
}

export interface SidewaysSizes {
  /** How long the row is, and the room for it. */
  length: number;
  room: number;
  /** `null` while people swipe it. */
  way: SidewaysWay | null;
}

export interface SidewaysReading {
  sizes: SidewaysSizes;
  spots: Spot[];
  /** As `canBegin` asks for it. */
  place: SidewaysRoom;
  offset: number;
}

export interface SidewaysWish {
  /** Whether the page may move it at all. */
  able: boolean;
  minWidth: number;
  pace: number;
  /** The way it has now. */
  way: SidewaysWay | null;
}

/** Room for a scrollbar, in px. */
const SCROLLBAR = 24;

/** Measures it all. */
export function readSizes(
  { track, stage, frame, list }: SidewaysBoxes,
  { able, minWidth, pace, way }: SidewaysWish,
): SidewaysReading | null {
  const seen = viewOf(track);
  if (!seen) return null;
  const { box, view, offset, scroller, page, from } = seen;
  const [length, room] = [list.offsetWidth, frame.clientWidth];
  const rtl = isRtl(list);
  const spots = [...list.children].map((item) => {
    const { offsetLeft, offsetWidth: size } = item as HTMLElement;
    return { start: rtl ? length - offsetLeft - size : offsetLeft, size };
  });
  const place = {
    view: view.size,
    // Resolved to px there, whatever the page has written in the variable.
    bar: Number.parseFloat(getComputedStyle(stage).scrollMarginTop) || 0,
    stage: stage.offsetHeight,
    from,
    after: page.scrollHeight - from - box.size,
    over: length - room,
    pace: within(pace, 0.1, 10, 1),
  };
  // The way may bring a scrollbar, which must not take the width for it away again.
  const isWide = track.offsetWidth >= minWidth - (way ? SCROLLBAR : 0);
  const can = able && isWide && canHold(track, scroller);
  return { sizes: { length, room, way: can ? sidewaysWay(place) : null }, spots, place, offset };
}

/** Calls `onSize` when the track, one of `inner`, or the page or box around them has another size. */
export function watchSizes(
  track: Element,
  inner: readonly (Element | null)[],
  onSize: () => void,
): (() => void) | undefined {
  if (typeof ResizeObserver === "undefined") return undefined;
  const sizes = new ResizeObserver(onSize);
  for (const box of [track, ...inner, findScroller(track, "y"), track.ownerDocument.body]) {
    if (box) sizes.observe(box);
  }
  return () => sizes.disconnect();
}

type TimelineClass = new (options: { source: Element }) => AnimationTimeline;
/** Written out, because the types of older TypeScripts lack it, as Firefox lacks the thing. */
const timelineClass = () => (globalThis as { ScrollTimeline?: TimelineClass }).ScrollTimeline;

const shifted = (list: Element, px: number) => `translateX(${(isRtl(list) ? 1 : -1) * px}px)`;

/**
 * Lets the browser move the row by itself where it can. By the page and not by the row's own way
 * through the view: that begins below the page's scroll-padding in some browsers and not in others.
 */
export function playRow(
  list: HTMLElement,
  way: SidewaysWay,
  over: number,
): (() => void) | undefined {
  const Timeline = timelineClass();
  const page = viewOf(list)?.page;
  if (!Timeline || !page || !list.animate) return undefined;
  const animation = list.animate({ transform: ["none", shifted(list, over)] }, {
    fill: "both",
    timeline: new Timeline({ source: page }),
    rangeStart: `${way.start}px`,
    rangeEnd: `${way.start + way.length}px`,
  } as KeyframeAnimationOptions);
  return () => animation.cancel();
}

/** Moves the row in a browser that can't do it by itself. `null` puts it back. */
export function moveRow(list: HTMLElement, px: number | null): void {
  list.style.transform = px === null || timelineClass() ? "" : shifted(list, px);
}

/** Sets the light on its line, in a box as long as that. It is `part` of the line long. */
export function moveLight(light: HTMLElement, share: number, part: number): void {
  const side = isRtl(light) ? -1 : 1;
  light.style.transform = `translateX(${side * share * (1 - part) * 100}%)`;
}

/** What the last frame was drawn by. */
export interface SidewaysFrame {
  offset: number;
  way: SidewaysWay | null;
}

/**
 * The scroll position at which people are still at the same item after the sizes have changed, or
 * `null` when the row wasn't held and nobody was swiping it.
 */
export function homeOf(
  { box, view, from }: SidewaysView,
  { offset, way: was }: SidewaysFrame,
  way: SidewaysWay | null,
  share: number,
): number | null {
  const wasHeld = was && offset > was.start && offset < was.start + was.length;
  // A row that has become a swiped one stays where it was on the screen.
  if (!way) return wasHeld ? from - was.top : null;
  const isSeen = box.start < view.start + view.size && box.start + box.size > view.start;
  return wasHeld || (!was && share > 0 && isSeen) ? way.start + share * way.length : null;
}

/** Room to the edge for something that is brought into sight, in px. */
const AIR = 16;

/**
 * How far the row has to go so that `target` in it can be seen, when it has gone `now`. With `now`
 * `null` it comes to the start.
 */
export function reachOf(list: Element, target: Element, room: number, now: number | null): number {
  const [row, box] = [list.getBoundingClientRect(), target.getBoundingClientRect()];
  const start = (isRtl(list) ? row.right - box.right : box.left - row.left) - AIR;
  return now === null ? start : Math.min(start, Math.max(start + box.width + 2 * AIR - room, now));
}
