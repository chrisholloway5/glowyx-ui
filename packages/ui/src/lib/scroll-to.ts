/**
 * Scrolls to an element and tells when it is there. Kept free of "use client" so any module can import
 * it, but it needs a page: call it in an event or an effect.
 */
import { findScroller, pageOf, placeInView } from "./scroll-range.js";
import { focusTarget } from "./skip-link-target.js";

export interface ScrollToElementOptions {
  /**
   * Where it comes to stand: at the start of the view, in its middle, or only just inside, which moves
   * nothing when all of it is in view already. Default `"start"`.
   */
  block?: "start" | "center" | "nearest" | undefined;
  /** The one box that may scroll. Without it every box around the element does, and the page. */
  within?: Element | null | undefined;
  /**
   * Room for a bar at the top, in px, on top of what `scroll-margin` and `scroll-padding` ask for.
   * Default `0`.
   */
  offset?: number | undefined;
  /** Whether it glides. It never does while the system asks for less motion. Default `true`. */
  smooth?: boolean | undefined;
  /** Gives the element the focus on arrival. Default `false`. */
  focus?: boolean | undefined;
}

type Block = NonNullable<ScrollToElementOptions["block"]>;

interface Move {
  box: Element;
  top: number;
}

interface Ride {
  boxes: readonly Element[];
  /** Ends it before it has arrived. `others` go on with another ride. */
  end: (others?: readonly Element[]) => void;
}

const rides = new Set<Ride>();

/** Keys that scroll, or go elsewhere. Any other, such as Shift, says nothing. */
const KEYS = /^(Arrow.+|Page.+|Home|End|Tab|Escape| )$/;

/** So long has a box to stand still, in frames and in ms, until it counts as stopped short. */
const STILL_FRAMES = 6;
const STILL_TIME = 100;

/**
 * So often it glides, and then goes the rest at once: on a slow page every glide passes something that gets
 * its true height only then. After so many goes it stays where it is, as what it looks for never stands still.
 */
const GLIDES = 2;
const GOES = 6;

const px = (length: string, whole: number) => {
  // "auto" is 0.
  const number = Number.parseFloat(length) || 0;
  return length?.endsWith("%") ? (number / 100) * whole : number;
};

/** Whether something between an element and a box stays where it is when that box scrolls. */
function isFixedIn(element: Element, box: Element): boolean {
  for (let each: Element | null = element; each && each !== box; each = each.parentElement) {
    if (getComputedStyle(each).position === "fixed") return true;
  }
  return false;
}

/** What can bring the element into view, from the inside out. */
function boxesAround(element: Element, within: Element | null | undefined): Element[] {
  if (within) return within !== element && within.contains(element) ? [within] : [];
  const boxes: Element[] = [];
  let from = element;
  for (;;) {
    const box = findScroller(from, "y") ?? pageOf(element);
    if (isFixedIn(from, box)) return boxes;
    boxes.push(box);
    if (box === pageOf(element)) return boxes;
    from = box;
  }
}

/** How far `item` is from where it should be in `area`, both as [start, end]. */
function wayTo(item: [number, number], area: [number, number], block: Block): number {
  const above = item[0] - area[0];
  const below = item[1] - area[1];
  if (block === "start") return above;
  if (block === "center") return (above + below) / 2;
  // Inside, or larger than the view and over both its edges.
  if (above * below <= 0) return 0;
  return Math.abs(above) < Math.abs(below) ? above : below;
}

/** Which boxes have to scroll, and to where. `null` when the element isn't drawn. */
function plan(
  element: Element,
  boxes: readonly Element[],
  block: Block,
  offset: number,
): Move[] | null {
  const page = pageOf(element);
  const { scrollMarginTop, scrollMarginBottom } = getComputedStyle(element);
  const moves: Move[] = [];
  /** How far the boxes further in will have moved it. */
  let moved = 0;
  for (const box of boxes) {
    const place = placeInView(element, box === page ? null : box, "y");
    if (!place) return null;
    const { view } = place;
    const style = getComputedStyle(box);
    const start = place.box.start - moved;
    const way = wayTo(
      [start - px(scrollMarginTop, 0), start + place.box.size + px(scrollMarginBottom, 0)],
      [
        view.start + px(style.scrollPaddingTop, view.size) + offset,
        view.start + view.size - px(style.scrollPaddingBottom, view.size),
      ],
      block,
    );
    const room = Math.max(0, box.scrollHeight - box.clientHeight);
    // Such a box, as in a chat, counts down from 0 at its end.
    const isReversed = style.flexDirection === "column-reverse" && style.display.endsWith("flex");
    const [least, most] = isReversed ? [-room, 0] : [0, room];
    const top = Math.min(most, Math.max(least, box.scrollTop + way));
    const step = top - box.scrollTop;
    if (Math.abs(step) < 1) continue;
    moved += step;
    moves.push({ box, top });
  }
  return moves;
}

const halt = (box: Element) => box.scrollTo({ top: box.scrollTop, behavior: "instant" });

/** Scrolls, and calls `then` when every box is there or has stopped. Returns what gives up waiting. */
function go(moves: readonly Move[], smooth: boolean, then: () => void): () => void {
  for (const { box, top } of moves) box.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
  // A hidden tab has no frames.
  if (document.hidden) {
    then();
    return () => {};
  }
  let last: number[] = [];
  let frames = 0;
  let since = performance.now();
  let frame = requestAnimationFrame(function step() {
    const now = moves.map(({ box }) => box.scrollTop);
    if (now.some((top, i) => top !== last[i])) {
      last = now;
      frames = 0;
      since = performance.now();
    } else frames++;
    const isThere = moves.every(({ top }, i) => Math.abs(top - (now[i] ?? top)) < 1);
    // The place itself says it sooner than scrollend, which some browsers don't have.
    if (isThere || (frames >= STILL_FRAMES && performance.now() - since >= STILL_TIME)) then();
    else frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}

/**
 * Scrolls to an element, or to the one with that id, and gives `true` when it has arrived. It gives
 * `false` when somebody scrolled in between, when another call took over, and when the element isn't
 * there or isn't drawn.
 *
 * ```ts
 * await scrollToElement("prices", { offset: 64, focus: true });
 * void scrollToElement(row, { block: "nearest", within: list });
 * ```
 *
 * Unlike `scrollIntoView()` it can leave the page alone and move one box (`within`), heeds the system's
 * wish for less motion, and corrects itself when something on the way has changed its height. With
 * `focus`, Tab and a screen reader go on from there. It only scrolls up and down.
 */
export function scrollToElement(
  target: Element | string,
  options: ScrollToElementOptions = {},
): Promise<boolean> {
  const { block = "start", within, offset = 0, smooth = true, focus = false } = options;
  const element = typeof target === "string" ? document.getElementById(target) : target;
  if (!element?.isConnected) return Promise.resolve(false);
  const boxes = boxesAround(element, within);
  if (within && boxes.length === 0) return Promise.resolve(false);

  /** Boxes that still glide for the call before. */
  const gliding = new Set<Element>();
  for (const ride of [...rides]) {
    const shared = ride.boxes.filter((box) => boxes.includes(box));
    if (shared.length === 0) continue;
    for (const box of shared) gliding.add(box);
    ride.end(boxes);
  }

  const before = document.activeElement;
  /** Whether somebody has gone into a field on the way: the focus would be taken from them in the middle of a word. */
  const isWriting = () => {
    const now = document.activeElement;
    return now !== before && now?.matches("input, textarea, select, [contenteditable]") === true;
  };

  return new Promise((resolve) => {
    const isStill = () =>
      !smooth ||
      document.hidden ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    const listening = new AbortController();
    let giveUp = () => {};
    let turns = 0;

    const finish = (arrived: boolean) => {
      giveUp();
      listening.abort();
      rides.delete(ride);
      if (arrived && focus && !isWriting()) focusTarget(element as HTMLElement);
      resolve(arrived);
    };
    const ride: Ride = {
      boxes,
      end: (others = []) => {
        for (const box of boxes) if (!others.includes(box)) halt(box);
        finish(false);
      },
    };
    /** Goes there, and again for as long as something that came on the way has pushed it off. */
    const move = () => {
      const moves = element.isConnected ? plan(element, boxes, block, offset) : null;
      // One that gets a new place goes there without a stop. The others would glide on to the old one.
      for (const box of gliding) if (!moves?.some((each) => each.box === box)) halt(box);
      gliding.clear();
      if (!moves) return finish(false);
      if (moves.length === 0 || turns === GOES) return finish(true);
      turns++;
      giveUp = go(moves, turns <= GLIDES && !isStill(), move);
    };

    const listen = { capture: true, passive: true, signal: listening.signal };
    window.addEventListener("wheel", () => ride.end(), listen);
    window.addEventListener("touchmove", () => ride.end(), listen);
    // On a scrollbar, the target is the box itself.
    window.addEventListener(
      "pointerdown",
      ({ target }) => boxes.includes(target as Element) && ride.end(),
      listen,
    );
    window.addEventListener("keydown", ({ key }) => KEYS.test(key) && ride.end(), listen);
    // Hidden, it would stand still half way.
    document.addEventListener(
      "visibilitychange",
      () => {
        if (!document.hidden) return;
        giveUp();
        turns = 0;
        move();
      },
      { signal: listening.signal },
    );
    rides.add(ride);
    move();
  });
}
