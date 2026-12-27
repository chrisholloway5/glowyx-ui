"use client";

import { type RefObject, useCallback } from "react";
import { useAttach } from "./use-attach.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseScrollLockOptions {
  /** The box to lock, and only that. Without it the whole page is locked. */
  target?: RefObject<HTMLElement | null> | undefined;
  /** Holds the place of a scrollbar that was there, so that nothing moves sideways. Default `true`. */
  keepGutter?: boolean | undefined;
}

const LOCKED = "data-glowyx-scroll-locked";
const GUTTER = "data-glowyx-scroll-gutter";
const ROOM = "data-glowyx-scroll-room";

// Attributes and rules, no inline styles but a variable of our own: the others hold one old value,
// and two locks that end in another order than they began would put back the wrong one.
const css = `[${LOCKED}=""],[${LOCKED}=body]>body{overflow:hidden!important}[${GUTTER}]{scrollbar-gutter:stable!important}[${ROOM}=left]{padding-left:var(--glowyx-scroll-room)!important}[${ROOM}=right]{padding-right:var(--glowyx-scroll-room)!important}`;

const sheets = new WeakMap<Document, CSSStyleSheet>();

function addRules(element: Element): void {
  const root = element.getRootNode() as Document | ShadowRoot;
  const document = element.ownerDocument;
  const Sheet = document.defaultView?.CSSStyleSheet;
  // A made sheet, as a strict security policy forbids a style element.
  if (Sheet && "replaceSync" in Sheet.prototype && root.adoptedStyleSheets) {
    let sheet = sheets.get(document);
    if (!sheet) {
      sheet = new Sheet();
      sheet.replaceSync(css);
      sheets.set(document, sheet);
    }
    if (!root.adoptedStyleSheets.includes(sheet)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    }
    return;
  }
  const parent = "head" in root ? root.head : root;
  if (parent.querySelector("style[data-glowyx-scroll-lock]")) return;
  const style = document.createElement("style");
  style.setAttribute("data-glowyx-scroll-lock", "");
  style.textContent = css;
  parent.append(style);
}

/** Whether the finger's move scrolls a box inside the page, or is needed for something else. */
function isUseful(event: TouchEvent, dx: number, dy: number): boolean {
  const sideways = Math.abs(dx) > Math.abs(dy);
  for (const node of event.composedPath()) {
    if (!(node instanceof Element)) continue;
    // The page's own scroller is what is locked.
    if (node === document.body || node === document.documentElement) return false;
    if (node instanceof HTMLInputElement && node.type === "range") return true;
    const style = getComputedStyle(node);
    if (!/auto|scroll/.test(sideways ? style.overflowX : style.overflowY)) continue;
    const room = sideways
      ? node.scrollWidth - node.clientWidth
      : node.scrollHeight - node.clientHeight;
    if (room < 1) continue;
    const at = sideways ? node.scrollLeft : node.scrollTop;
    // From right to left the sideways place runs from 0 down to minus the room.
    const low = sideways && style.direction === "rtl" ? -room : 0;
    const move = sideways ? dx : dy;
    // The finger goes one way, the content's place the other.
    if (move > 0 ? at > low + 0.5 : at < low + room - 0.5) return true;
  }
  return false;
}

/** On iPhones a hidden overflow lets some drags through, as while the address bar is folded. */
function holdTouches(): () => void {
  let x = 0;
  let y = 0;
  const onStart = ({ touches: [touch] }: TouchEvent) => {
    if (touch) ({ clientX: x, clientY: y } = touch);
  };
  const onMove = (event: TouchEvent) => {
    const [touch] = event.touches;
    // Two fingers zoom, and one moves about in what is zoomed.
    if (!touch || event.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01) return;
    const dx = touch.clientX - x;
    const dy = touch.clientY - y;
    x = touch.clientX;
    y = touch.clientY;
    // The handles of marked text are dragged, too.
    if (!event.cancelable || getSelection()?.isCollapsed === false) return;
    if (!isUseful(event, dx, dy)) event.preventDefault();
  };
  const moving = { capture: true, passive: false };
  document.addEventListener("touchstart", onStart, { capture: true, passive: true });
  document.addEventListener("touchmove", onMove, moving);
  return () => {
    document.removeEventListener("touchstart", onStart, { capture: true });
    document.removeEventListener("touchmove", onMove, moving);
  };
}

/** How wide it lays out what is in it. Html counts the gutter to its clientWidth, a box doesn't. */
const widthOf = (element: HTMLElement) =>
  element === document.documentElement ? element.offsetWidth : element.clientWidth;

/**
 * Safari before 18.2 knows no gutter, and WebKit keeps none for a scrollbar that the page draws
 * itself. A padding then holds its place.
 */
function holdRoom(element: HTMLElement, width: number): void {
  const room = widthOf(element) - width;
  if (room < 1) return;
  const style = getComputedStyle(element);
  // From right to left a box has its scrollbar on the left. That of the page stays on the right.
  const side = element !== document.documentElement && style.direction === "rtl" ? "left" : "right";
  const own = style.getPropertyValue(`padding-${side}`);
  const outside = element.offsetWidth;
  element.style.setProperty("--glowyx-scroll-room", `${(Number.parseFloat(own) || 0) + room}px`);
  element.setAttribute(ROOM, side);
  // A box whose width is that of its content would grow by it.
  if (element.offsetWidth !== outside) freeRoom(element);
}

function freeRoom(element: HTMLElement): void {
  element.removeAttribute(ROOM);
  element.style.removeProperty("--glowyx-scroll-room");
}

interface Locks {
  count: number;
  /** How many of them hold the scrollbar's place. */
  gutters: number;
  hadBar: boolean;
  /** What it was before, with the scrollbar. */
  width: number;
  free: () => void;
}

const locked = new WeakMap<Element, Locks>();

const hasOverflow = (element: Element) => !/^(visible)?$/.test(getComputedStyle(element).overflowY);

function begin(element: HTMLElement): Locks {
  const root = document.documentElement;
  const isPage = element === root;
  addRules(element);
  const style = getComputedStyle(element);
  const bar = isPage
    ? // A dialog may hold the page already. Its gutter then stands where the scrollbar was, and
      // clientWidth counts it as part of the page.
      window.innerWidth -
      (/stable/.test(style.scrollbarGutter ?? "") ? root.offsetWidth : root.clientWidth)
    : element.offsetWidth -
      element.clientWidth -
      (Number.parseFloat(style.borderLeftWidth) || 0) -
      (Number.parseFloat(style.borderRightWidth) || 0);
  // The window scrolls by the overflow of html, or by that of body where html has none. On the wrong
  // one it would turn body into a scrolling box, and what sticks in it would let go.
  const onBody = isPage && !hasOverflow(element);
  const width = widthOf(element);
  element.setAttribute(LOCKED, onBody ? "body" : "");
  const release =
    isPage && typeof CSS !== "undefined" && CSS.supports?.("-webkit-touch-callout", "none")
      ? holdTouches()
      : undefined;
  return {
    count: 0,
    gutters: 0,
    // Room on both sides is of the page's own making, and right as it is.
    hadBar: bar >= 1 && !/both-edges/.test(style.scrollbarGutter ?? ""),
    width,
    free() {
      element.removeAttribute(LOCKED);
      release?.();
    },
  };
}

const nothing: RefObject<HTMLElement | null> = { current: null };

/** Holds the element still until the function it returns is called. Every lock on it counts. */
function hold(element: HTMLElement, keepGutter: boolean): () => void {
  const locks = locked.get(element) ?? begin(element);
  locked.set(element, locks);
  locks.count += 1;
  if (keepGutter) locks.gutters += 1;
  const update = () => {
    const holds = locks.hadBar && locks.gutters > 0;
    if (holds === element.hasAttribute(GUTTER)) return;
    element.toggleAttribute(GUTTER, holds);
    if (holds) holdRoom(element, locks.width);
    else freeRoom(element);
  };
  update();
  return () => {
    locks.count -= 1;
    if (keepGutter) locks.gutters -= 1;
    update();
    if (locks.count > 0) return;
    locked.delete(element);
    locks.free();
  };
}

/** Holds the page, for html as for body, or else the one box. */
function lock(element: HTMLElement, keepGutter: boolean): () => void {
  const { body, documentElement: root } = document;
  if (element !== root && element !== body) return hold(element, keepGutter);
  // Where both have an overflow, body is a box that scrolls inside the window. Not when a Dialog has
  // just given them one, as it does in Safari before 18.2: that ends with the Dialog.
  const both =
    !root.hasAttribute("data-base-ui-scroll-locked") && hasOverflow(root) && hasOverflow(body);
  const freeRoot = hold(root, keepGutter);
  const freeBody = both ? hold(body, keepGutter) : undefined;
  return () => {
    freeBody?.();
    freeRoot();
  };
}

/**
 * Keeps the page from scrolling while something covers it, or with `target` one box. It is free again
 * when the last lock on it ends, in whatever order they end. The place it was scrolled to stays, and
 * so does the room of the scrollbar.
 *
 * Dialog, Drawer and the other popups of the library do this by themselves.
 */
export function useScrollLock(
  active = true,
  { target, keepGutter = true }: UseScrollLockOptions = {},
): void {
  const wholePage = target === undefined;

  useIsomorphicLayoutEffect(() => {
    if (active && wholePage) return lock(document.documentElement, keepGutter);
  }, [active, wholePage, keepGutter]);

  useAttach<HTMLElement>(
    target ?? nothing,
    useCallback(
      (element) => (active ? lock(element, keepGutter) : undefined),
      [active, keepGutter],
    ),
  );
}
