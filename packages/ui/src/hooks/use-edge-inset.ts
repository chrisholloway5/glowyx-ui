"use client";

import {
  type RefCallback,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { coverEdge } from "../lib/cover-edge.js";
import type { Edge } from "../lib/edge-inset.js";
import { isEditable } from "../lib/hotkey.js";

export interface UseEdgeInsetOptions {
  /** `false` gives the bar's room back: set it when the bar begins to leave. Default `true`. */
  active?: boolean | undefined;
  /** Bars with a lower number are nearer the edge; those with the same one stand as they came. Default `0`. */
  order?: number | undefined;
  /** The element that scrolls, when it isn't the page. The bar has to be inside it or beside it. */
  container?: RefObject<HTMLElement | null> | undefined;
}

interface Bar {
  element: HTMLElement;
  order: number;
  height: number;
}

/** The bars at one edge of one scrolling element. */
interface Side {
  bars: Bar[];
  /** The app's own scroll-padding in the style attribute, to be put back. */
  padding: string;
  /** While somebody types in one of the bars: the scroll-padding that is off for that moment, and its priority. */
  off?: [value: string, priority: string] | undefined;
}

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const sides: Record<Edge, WeakMap<HTMLElement, Side>> = {
  top: new WeakMap(),
  bottom: new WeakMap(),
};

/**
 * Between a bar and what has focus: its ring needs room. Of a field, Firefox and Safari only scroll to the line of
 * text, so what stands above and below it inside the field, up to 12 px, has to fit in here.
 */
const CLEAR = "0.75rem";

const px = (value: string) => Number.parseFloat(value) || 0;

/** The room a bar takes, its margins with it: a floating bar's gap is its margin. */
function roomOf(element: HTMLElement, height = element.offsetHeight): number {
  const style = getComputedStyle(element);
  // Hidden by a media query, say.
  if (style.display === "none") return 0;
  return height + px(style.marginTop) + px(style.marginBottom);
}

/** Tells the page, and each bar, how much room the bars take. */
function write(root: HTMLElement, edge: Edge, side: Side) {
  let sum = 0;
  for (const { element, height } of side.bars) {
    element.style.setProperty("--glowyx-inset-before", `${sum}px`);
    sum += height;
  }
  const inset = `--glowyx-inset-${edge}`;
  const padding = `scroll-padding-${edge}`;
  // Without ours for a moment, so that the app's own can be read: it may change with the window's width.
  root.style.setProperty(padding, side.padding);
  if (side.bars.length === 0) {
    root.style.removeProperty(inset);
    root.style.removeProperty(`--glowyx-kept-${edge}`);
    return;
  }
  const own = getComputedStyle(root).getPropertyValue(padding);
  root.style.setProperty(inset, `${sum}px`);
  // The browser adds a heading's scroll margin to the padding below. So whatever keeps clear of the bars by
  // its margin takes this off again, or a jump would end the height of the bars too low.
  root.style.setProperty(`--glowyx-kept-${edge}`, `${sum}px`);
  // Keeps what gets focus, or is jumped to, from hiding behind a bar.
  root.style.setProperty(
    padding,
    `calc(${!own || own === "auto" ? "0px" : own} + var(${inset}, 0px) + ${CLEAR})`,
  );
  if (side.off) turnOff(root, edge, side);
}

function turnOff(root: HTMLElement, edge: Edge, side: Side) {
  const padding = `scroll-padding-${edge}`;
  side.off = [root.style.getPropertyValue(padding), root.style.getPropertyPriority(padding)];
  // SitePage's own rule is !important too.
  root.style.setProperty(padding, "0px", "important");
}

function turnOn(root: HTMLElement, edge: Edge, side: Side) {
  if (!side.off) return;
  const padding = `scroll-padding-${edge}`;
  const [value, priority] = side.off;
  side.off = undefined;
  // Somebody else may have written there meanwhile, on top of nothing.
  if (root.style.getPropertyPriority(padding)) root.style.setProperty(padding, value, priority);
  else write(root, edge, side);
}

/** Whether a bar is where it sticks, or on its way there. The box around it may keep it out of view. */
function isInPlace(root: HTMLElement, edge: Edge, element: HTMLElement): boolean {
  const bar = element.getBoundingClientRect();
  const view = root === document.documentElement ? undefined : root.getBoundingClientRect();
  const stop = px(getComputedStyle(element)[edge]);
  const top = (view?.top ?? 0) + (edge === "top" ? stop : 0);
  const bottom = (view?.bottom ?? window.innerHeight) - (edge === "bottom" ? stop : 0);
  return bar.top >= top - 1 && bar.bottom <= bottom + 1;
}

/** At once, which also ends a smooth way there. */
function putBack(root: HTMLElement, top: number) {
  // jsdom lacks it.
  root.scrollTo?.({ top, behavior: "instant" });
}

/**
 * Chrome moves the page for what gets the focus before it tells of it. So this says where the page was before:
 * at the key, when Tab leads into the bar, and else as something lets go of the focus for it.
 */
function watchFocus(
  root: HTMLElement,
  element: HTMLElement,
  tell: (place: number, event: FocusEvent) => void,
  isWanted = () => true,
): () => void {
  let place: number | undefined;
  function note() {
    if (!isWanted()) return;
    place = root.scrollTop;
    requestAnimationFrame(() => {
      place = undefined;
    });
  }
  function press({ key }: KeyboardEvent) {
    if (key === "Tab") note();
  }
  function leave({ relatedTarget }: FocusEvent) {
    if (element.contains(relatedTarget as Node | null)) note();
  }
  function enter(event: FocusEvent) {
    if (place !== undefined) tell(place, event);
  }
  document.addEventListener("keydown", press, true);
  document.addEventListener("focusout", leave, true);
  element.addEventListener("focusin", enter);
  return () => {
    document.removeEventListener("keydown", press, true);
    document.removeEventListener("focusout", leave, true);
    element.removeEventListener("focusin", enter);
  };
}

/**
 * With each letter the browser scrolls the cursor into view, clear of the scroll-padding. A cursor in a bar that
 * sticks lies in the very room that the padding keeps for the bar, so Chrome and Safari would move the page each
 * time, and never get there. So the padding is off while a letter or the focus comes, and only then: a link that
 * is followed from the bar still ends below it.
 */
function keepStill(root: HTMLElement, edge: Edge, side: Side, element: HTMLElement): () => void {
  let frame = 0;
  function end() {
    cancelAnimationFrame(frame);
    turnOn(root, edge, side);
  }
  function type(event: Event) {
    const field = (event.composedPath()[0] ?? null) as HTMLElement | null;
    if (!isEditable(field)) return;
    const { key, inputType } = event as Partial<KeyboardEvent & InputEvent>;
    // Neither writes anything, and both may lead to another place in the page.
    const isEnter = key === "Enter" || inputType === "insertLineBreak";
    if (key === "Tab" || (isEnter && field?.localName === "input")) return end();
    if (!side.off) {
      if (!isInPlace(root, edge, element)) return;
      turnOff(root, edge, side);
    }
    cancelAnimationFrame(frame);
    // Safari may scroll as late as after the layout of the next frame.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(end);
    });
  }
  const unwatch = watchFocus(
    root,
    element,
    (place, event) => {
      if (!isEditable(event.target)) return;
      // On a smooth page it has only begun to move. Else a way that the app itself has begun goes on.
      const isSmooth = getComputedStyle(root).scrollBehavior === "smooth";
      if (isSmooth || root.scrollTop !== place) putBack(root, place);
    },
    () => isInPlace(root, edge, element),
  );
  element.addEventListener("focusin", type);
  // A key moves the cursor, too. What is pasted, dictated or comes from an input method has no key.
  element.addEventListener("keydown", type, true);
  element.addEventListener("beforeinput", type, true);
  element.addEventListener("focusout", end);
  return () => {
    unwatch();
    element.removeEventListener("focusin", type);
    element.removeEventListener("keydown", type, true);
    element.removeEventListener("beforeinput", type, true);
    element.removeEventListener("focusout", end);
    end();
  };
}

function addBar(root: HTMLElement, edge: Edge, element: HTMLElement, order: number): () => void {
  const side = sides[edge].get(root) ?? {
    bars: [],
    padding: root.style.getPropertyValue(`scroll-padding-${edge}`),
  };
  sides[edge].set(root, side);
  const bar: Bar = { element, order, height: roomOf(element) };
  // The sort keeps the order of equals.
  side.bars = [...side.bars, bar].sort((a, b) => a.order - b.order);
  write(root, edge, side);

  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(([entry]) => {
      // To the fraction of a pixel, and without the scale of a bar that is coming in.
      const height = roomOf(element, entry?.borderBoxSize?.[0]?.blockSize);
      if (height === bar.height) return;
      bar.height = height;
      write(root, edge, side);
    });
    observer.observe(element, { box: "border-box" });
  }
  const letGo = keepStill(root, edge, side, element);

  return () => {
    observer?.disconnect();
    letGo();
    side.bars = side.bars.filter((other) => other !== bar);
    write(root, edge, side);
    if (side.bars.length === 0) sides[edge].delete(root);
  };
}

/**
 * The browser goes after what gets the focus, to where the bar was waiting, or still is on its way. So the bar is
 * there at once, and the page back where it was.
 */
function stay(root: HTMLElement, element: HTMLElement, top: number) {
  const own = element.style.transition;
  element.style.transition = "none";
  let frames = 2;
  function hold() {
    putBack(root, top);
    if (frames-- > 0) requestAnimationFrame(hold);
    else element.style.transition = own;
  }
  hold();
}

/**
 * For a bar that is fixed to the top or the bottom of the screen: put the ref it returns on the bar,
 * and `bottom: var(--glowyx-inset-before, 0px)` in its styles. Bars at one edge then stand on each
 * other, `--glowyx-inset-bottom` on the page says how much room they take together, and what gets
 * focus scrolls clear of them.
 */
export function useEdgeInset(
  edge: Edge,
  options: UseEdgeInsetOptions = {},
): RefCallback<HTMLElement> {
  const { active = true, order = 0, container } = options;
  // In state, so that a bar that comes later, or is replaced, is noticed.
  const [element, setElement] = useState<HTMLElement | null>(null);
  const place = useRef<number>(undefined);

  // Before the first paint, or the bars would be seen to jump.
  useBrowserLayoutEffect(() => {
    if (!element) return;
    const page = document.documentElement;
    const root = container?.current ?? page;
    if (!active) {
      return watchFocus(root, element, (at) => {
        // Only a bar that comes back for the focus reads it. One that scrolls with the page is left where it is.
        place.current = at;
        requestAnimationFrame(() => {
          place.current = undefined;
        });
      });
    }
    if (place.current !== undefined) stay(root, element, place.current);
    const remove = addBar(root, edge, element, order);
    // Toasts are beside such a box, so they hear of its bars from the page.
    const uncover = edge === "bottom" && root !== page ? coverEdge(element) : undefined;
    return () => {
      uncover?.();
      remove();
    };
  }, [element, active, edge, order, container]);

  return setElement;
}
