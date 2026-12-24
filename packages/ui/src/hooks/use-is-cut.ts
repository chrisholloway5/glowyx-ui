"use client";

import { type RefCallback, useCallback, useEffect, useRef, useState } from "react";

export interface UseIsCutOptions {
  /**
   * What to look at: `"inline"` the width, for one line that ends in dots; `"block"` the height, for a
   * text with a limited number of lines; `"both"`. Default `"both"`.
   */
  axis?: "inline" | "block" | "both" | undefined;
  /** Stops the measuring: nothing counts as cut. Default `false`. */
  disabled?: boolean | undefined;
}

export interface UseIsCutReturn {
  /** Goes on the element whose text may be cut. */
  ref: RefCallback<HTMLElement>;
  /** `true` while some of its text can't be seen. */
  cut: boolean;
}

interface Watched {
  axis: NonNullable<UseIsCutOptions["axis"]>;
  report: (cut: boolean) => void;
}

/** Layout counts in 64ths of a pixel, so less than this is no difference. */
const HAIR = 0.1;

/** The room between an element's paddings, in the pixels of `getBoundingClientRect`. */
function contentBox(element: HTMLElement) {
  const box = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const px = (value: string) => Number.parseFloat(value) || 0;
  // An element that is scaled, as a popup is while it opens, has scaled paddings too.
  const drawn = element.offsetWidth;
  const scale = drawn > 0 && Math.abs(box.width - drawn) >= 1 ? box.width / drawn : 1;
  return {
    left: box.left + (px(style.borderLeftWidth) + px(style.paddingLeft)) * scale,
    right: box.right - (px(style.borderRightWidth) + px(style.paddingRight)) * scale,
    bottom: box.bottom - (px(style.borderBottomWidth) + px(style.paddingBottom)) * scale,
    /** One line's height, or 0 when the font decides. */
    line: px(style.lineHeight) * scale,
  };
}

function textOf(element: HTMLElement): Range {
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  return range;
}

function isCutInline(element: HTMLElement): boolean {
  const over = element.scrollWidth - element.clientWidth;
  // Both are rounded, so a text half a pixel too long can look as if it fit. Then only the true width tells.
  if (over > 1) return true;
  const text = textOf(element).getBoundingClientRect();
  const { left, right } = contentBox(element);
  return text.width > right - left + HAIR;
}

function isCutBlock(element: HTMLElement): boolean {
  const over = element.scrollHeight - element.clientHeight;
  if (over < 1) return false;
  // Letters are taller than a tight line height, and stick out of the box with nothing cut off. So a line
  // counts as cut when at least a quarter of it is outside.
  const { bottom, line } = contentBox(element);
  return [...textOf(element).getClientRects()].some(
    ({ top, height }) => top + height / 2 + (line || height) / 4 > bottom + HAIR,
  );
}

/** What every element with this hook shares: one observer, one frame, one ear for late fonts. */
const watched = new Map<HTMLElement, Set<Watched>>();
const waiting = new Set<HTMLElement>();
let frame: number | undefined;
let observer: ResizeObserver | undefined;
let zoom = 1;

/** Reads all the elements before anybody hears of it: an answer that changes the page would make the browser lay it out again for the next. */
function measure(elements: readonly HTMLElement[]): void {
  const answers: [Watched["report"], boolean][] = [];
  for (const element of elements) {
    // One that isn't shown has no answer yet: the observer comes back when it has a size.
    if (element.getClientRects().length === 0) continue;
    for (const { axis, report } of watched.get(element) ?? []) {
      const cut =
        (axis !== "block" && isCutInline(element)) || (axis !== "inline" && isCutBlock(element));
      answers.push([report, cut]);
    }
  }
  for (const [report, cut] of answers) report(cut);
}

function ask(elements: Iterable<HTMLElement>): void {
  for (const element of elements) waiting.add(element);
  if (frame !== undefined) return;
  frame = requestAnimationFrame(() => {
    frame = undefined;
    const now = [...waiting];
    waiting.clear();
    measure(now);
  });
}

const askAll = () => ask(watched.keys());

/** Zooming moves letters by parts of a pixel, and a box with a width in px keeps its size. */
function askWhenZoomed() {
  if (window.devicePixelRatio === zoom) return;
  zoom = window.devicePixelRatio;
  askAll();
}

function watch(element: HTMLElement, one: Watched): () => void {
  if (watched.size === 0) {
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver((entries) =>
        measure(entries.map(({ target }) => target as HTMLElement)),
      );
    }
    zoom = window.devicePixelRatio;
    window.addEventListener("resize", askWhenZoomed);
    document.fonts?.addEventListener("loadingdone", askAll);
  }
  const others = watched.get(element);
  if (others) others.add(one);
  else watched.set(element, new Set([one]));
  // An observer reports what it is given at once. The second hook on an element has to ask.
  if (observer && !others) observer.observe(element);
  else ask([element]);

  return () => {
    const left = watched.get(element);
    left?.delete(one);
    if (left?.size) return;
    watched.delete(element);
    waiting.delete(element);
    observer?.unobserve(element);
    if (watched.size > 0) return;
    observer?.disconnect();
    observer = undefined;
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    window.removeEventListener("resize", askWhenZoomed);
    document.fonts?.removeEventListener("loadingdone", askAll);
  };
}

/**
 * Says whether the text of the element that gets `ref` is cut off by its box, and says so again when
 * the box, the text or its font changes. Starts `false`, also on a server.
 *
 * A change of the text is noticed when the component that calls the hook renders.
 */
export function useIsCut({
  axis = "both",
  disabled = false,
}: UseIsCutOptions = {}): UseIsCutReturn {
  const [cut, setCut] = useState(false);
  const told = useRef(false);
  /** React hears of an answer only when it is another one. */
  const report = useCallback((next: boolean) => {
    if (told.current === next) return;
    told.current = next;
    setCut(next);
  }, []);
  const held = useRef<{ element: HTMLElement; stop?: () => void; isNew: boolean } | null>(null);

  // React calls it with null and then with the element again when axis or disabled changes, or when
  // somebody joins it with a ref of their own in a new function at every render.
  const ref = useCallback(
    (element: HTMLElement | null) => {
      held.current?.stop?.();
      held.current = element && {
        element,
        ...(!disabled && { stop: watch(element, { axis, report }) }),
        isNew: true,
      };
      // Only when it is really gone: an answer taken back in between would start another render each time.
      if (!element) queueMicrotask(() => held.current || report(false));
    },
    [axis, disabled, report],
  );

  // After every render, because any may have changed the text. A new element is being measured already.
  useEffect(() => {
    const now = held.current;
    if (now?.stop && !now.isNew) ask([now.element]);
    if (now) now.isNew = false;
  });

  // The last answer is kept while it is disabled: a button that opens the text, and stops the measuring
  // meanwhile, must not go for a moment when the text is closed again, or it would lose the focus.
  return { ref, cut: cut && !disabled };
}
