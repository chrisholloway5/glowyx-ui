"use client";

import { type RefCallback, useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { observeSize } from "../lib/observe-size.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface TextFit {
  /** The size of the font, in px at the browser's normal text size, as `min` and `max` are. */
  size: number;
  /** `false` when the text is too long even at `min`. */
  fits: boolean;
}

export interface UseTextFitOptions {
  /** The smallest size, in px at the browser's normal text size. Default 16. */
  min?: number | undefined;
  /**
   * The largest size, in the same px. `"inherit"` is the size of the text around: the text then only
   * shrinks. Default 160.
   */
  max?: number | "inherit" | undefined;
  /** At most so many lines. Default 1 with `by="width"`, and no limit with `by="box"`. */
  lines?: number | undefined;
  /** What the text has to fit into: the `"width"` of the box, or the width and height of a `"box"`. Default `"width"`. */
  by?: "width" | "box" | undefined;
  /** Stops the measuring, and keeps the last size. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * Set it when the box is a container (`container-type: inline-size`). Then the size of a single line
   * is written as a part of the box's width, and the browser follows that by itself. Default `false`.
   */
  fluid?: boolean | undefined;
  /** The text, if you have it as such: a size is guessed from it for the server's picture. It needs `fluid`. */
  text?: string | undefined;
  /** Called with a new size after it is drawn. */
  onFit?: ((fit: TextFit) => void) | undefined;
}

export interface UseTextFitReturn {
  /** Goes on the text. */
  ref: RefCallback<HTMLElement>;
  /** Goes on what the text has to fit into, if that isn't the element around the text. */
  boxRef: RefCallback<HTMLElement>;
  /** The size in px at the browser's normal text size, or `null` before the first measuring. */
  size: number | null;
  /** The size for `style.fontSize`. */
  fontSize: string;
  /** `false` when the text is too long even at `min`. Let it wrap then. */
  fits: boolean;
}

interface Fit extends TextFit {
  /** The size at which one line fills the box, in per cent of its width. */
  share: number | null;
}

interface Wish {
  min: number;
  max: number | "inherit";
  lines: number;
  by: "width" | "box";
}

/** What the last answer was given for, before there is one. */
const nothingAsked = { words: "", room: "", width: 0, height: 0 };

const px = (value: string) => Number.parseFloat(value) || 0;
/** What the size is written with: a hundredth of a px, never rounded up. */
const down = (size: number) => Math.floor(size * 100) / 100;
/** Browsers lay out in 64ths of a px, and each word may be rounded. */
const HAIR = 0.5;
/** For so many ms a text doesn't grow back into the room that it took from itself. */
const SWING = 200;

/** The room inside a box, as it is laid out and before any transform. */
function roomIn(box: HTMLElement): { width: number; height: number } {
  const style = getComputedStyle(box);
  const outer = style.boxSizing === "border-box";
  const between = (size: string, ...edges: string[]) =>
    Number.parseFloat(size) -
    (outer ? edges.reduce((sum, edge) => sum + px(style.getPropertyValue(edge)), 0) : 0);
  const borders = px(style.borderLeftWidth) + px(style.borderRightWidth);
  // Only with border-box does the style's width count a scrollbar.
  const bar = outer ? Math.round(box.offsetWidth - box.clientWidth - borders) : 0;
  return {
    width:
      between(
        style.width,
        "padding-left",
        "padding-right",
        "border-left-width",
        "border-right-width",
      ) - Math.max(0, bar),
    height: between(
      style.height,
      "padding-top",
      "padding-bottom",
      "border-top-width",
      "border-bottom-width",
    ),
  };
}

/** How many lines a text has. What is a little higher or lower, such as a superscript, starts none. */
function linesOf(text: HTMLElement): number {
  const range = text.ownerDocument.createRange();
  range.selectNodeContents(text);
  const rects = [...range.getClientRects()]
    .filter(({ width, height }) => width > 0 && height > 0)
    .sort((a, b) => a.top - b.top);
  let lines = 0;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const rect of rects) {
    if (rect.top + rect.height / 2 > bottom) lines += 1;
    else if (rect.bottom <= bottom) continue;
    bottom = rect.bottom;
  }
  return lines;
}

const copyStyle: Readonly<Record<string, string>> = {
  // Out of the flow, and where it can't make anything scroll.
  position: "fixed",
  top: "0",
  left: "0",
  visibility: "hidden",
  display: "block",
  "box-sizing": "border-box",
  margin: "0",
  "min-width": "0",
  "max-width": "none",
  height: "auto",
  "min-height": "0",
  "max-height": "none",
  overflow: "visible",
  // A size that has to be read at once mustn't be on its way.
  transition: "none",
  animation: "none",
  // A word that is broken to fit has no size at which it is too long.
  "overflow-wrap": "normal",
  hyphens: "manual",
  // Balanced lines are as many as plain ones, and take the browser longer.
  "text-wrap-style": "auto",
  "text-fit": "none",
};

/**
 * Finds the size on a copy beside the text, which is gone before the browser draws. So the font, the
 * spacing and the direction are those of the place, and the text that people see never moves.
 * `null` while there is nothing to measure, as in something hidden.
 */
function measure(text: HTMLElement, box: HTMLElement, { min, max, lines, by }: Wish): Fit | null {
  const room = roomIn(box);
  if (!(room.width > 0) || (by === "box" && !(room.height > 0)) || !text.textContent?.trim()) {
    return null;
  }
  // How many px of the page a px of ours is, when the browser's text is set larger.
  const unit = px(getComputedStyle(text.ownerDocument.documentElement).fontSize) / 16 || 1;
  const around = text.parentElement ?? box;
  const most = max === "inherit" ? px(getComputedStyle(around).fontSize) / unit : max;
  const least = Math.min(min, most);

  const copy = text.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...copy.querySelectorAll("[id]")]) element.removeAttribute("id");
  copy.setAttribute("aria-hidden", "true");
  copy.setAttribute("inert", "");
  const set = (name: string, value: string) => copy.style.setProperty(name, value, "important");
  for (const [name, value] of Object.entries(copyStyle)) set(name, value);
  const setSize = (size: number) => set("font-size", `${size * unit}px`);
  text.after(copy);
  try {
    if (by === "width" && lines === 1) {
      set("white-space", "nowrap");
      set("width", "max-content");
      const widthAt = (size: number) => {
        setSize(size);
        return Number.parseFloat(getComputedStyle(copy).width);
      };
      const target = room.width - HAIR;
      const within = (size: number) => Math.min(most, Math.max(least, size));
      let size = most;
      let width = widthAt(size);
      if (!(width > 0)) return null;
      // A line grows in step with its font, so one look and a division would do. But spacing in px,
      // hinting and fonts that change with their size bend the rule, so the answer is looked at again.
      for (let look = 0; look < 4; look++) {
        const next = within((size * target) / width);
        if (Math.abs(next - size) < 0.01) break;
        size = next;
        width = widthAt(size);
      }
      const filled = (size * target) / width;
      return {
        size: down(size),
        fits: width <= room.width,
        share: ((filled * unit) / room.width) * 100,
      };
    }

    const { whiteSpace } = getComputedStyle(copy);
    set("white-space", whiteSpace.startsWith("pre") ? "pre-wrap" : "normal");
    // Whole pixels are all that can be compared below, so one less is on the safe side.
    set("width", `${room.width - 1}px`);
    const fitsAt = (size: number) => {
      setSize(size);
      return (
        copy.scrollWidth <= copy.clientWidth &&
        (by === "width" || Number.parseFloat(getComputedStyle(copy).height) <= room.height) &&
        (lines === Number.POSITIVE_INFINITY || linesOf(copy) <= lines)
      );
    };
    if (fitsAt(most)) return { size: most, fits: true, share: null };
    if (!fitsAt(least)) return { size: least, fits: false, share: null };
    let [good, bad] = [least, most];
    // By ratios and not by differences: eight halvings are then as exact for small text as for large.
    for (let step = 0; step < 8; step++) {
      const middle = Math.sqrt(good * bad);
      if (fitsAt(middle)) good = middle;
      else bad = middle;
    }
    return { size: down(good), fits: true, share: null };
  } finally {
    copy.remove();
  }
}

/** What the picture of a text depends on, but for the room and for the size that is being looked for. */
function lookOf(text: HTMLElement): string {
  const style = getComputedStyle(text);
  const spacing = px(style.letterSpacing) / (px(style.fontSize) || 1);
  return [
    text.innerHTML,
    style.fontFamily,
    style.fontWeight,
    style.fontStyle,
    style.fontStretch,
    style.fontVariantCaps,
    style.fontVariantNumeric,
    style.fontVariationSettings,
    style.textTransform,
    spacing.toFixed(3),
  ].join("|");
}

/** How wide a text is about, in ems. Good enough for a first picture. */
function widthOf(text: string): number {
  let width = 0;
  for (const char of text) {
    if (
      /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]|\p{Extended_Pictographic}/u.test(
        char,
      )
    )
      width += 1;
    else if (/[MWmw@%\u2014]/.test(char)) width += 0.88;
    else if (/\p{Lu}/u.test(char)) width += 0.68;
    else if (/[iljtfrI1.,:;'!|()\s]/.test(char)) width += 0.32;
    else width += 0.57;
  }
  return width;
}

const rem = (size: number) => `${Number((size / 16).toFixed(5))}rem`;
const percent = (share: number) => `${Math.floor(share * 1000) / 1000}cqi`;

/**
 * Finds the largest font size at which a text still fits its box, and keeps it right when the box, the
 * text or its font changes. Under `min` it says that the text doesn't fit, and leaves it at `min`.
 */
export function useTextFit({
  min = 16,
  max = 160,
  by = "width",
  lines = by === "width" ? 1 : Number.POSITIVE_INFINITY,
  disabled = false,
  fluid = false,
  text: words,
  onFit,
}: UseTextFitOptions = {}): UseTextFitReturn {
  const [fit, setFit] = useState<Fit | null>(null);
  const shown = useRef(fit);
  const text = useRef<HTMLElement | null>(null);
  const ownBox = useRef<HTMLElement | null>(null);
  const watched = useRef<{ text: HTMLElement; box: HTMLElement; stop: () => void } | null>(null);
  /** What the last answer was given for: the text and the options, and the room. */
  const asked = useRef(nothingAsked);
  /** Whether an answer was set that no layout effect has seen yet. */
  const drawn = useRef(false);
  /** The room in which the text got so large that it brought a scrollbar, and when. */
  const lost = useRef({ room: "", at: 0 });

  /**
   * `rendered` is the look after a render. What it sets is drawn before the browser paints, and the
   * others need `flushSync` for that.
   */
  const check = useStableCallback((why: "rendered" | "changed" | "font") => {
    const at = watched.current;
    const mine = why === "rendered" && drawn.current;
    if (why === "rendered") drawn.current = false;
    if (disabled) asked.current = nothingAsked;
    if (!at || disabled) return;
    const { width, height } = roomIn(at.box);
    // Rounded, so that no fraction of a pixel sets it off.
    const room = `${width.toFixed(1)}|${by === "box" && height.toFixed(1)}`;
    const { fontSize: rootSize } = getComputedStyle(at.text.ownerDocument.documentElement);
    const { parentElement } = at.text;
    const around = max === "inherit" && parentElement && getComputedStyle(parentElement).fontSize;
    const words = [min, max, lines, by, rootSize, around, lookOf(at.text)].join("|");
    const before = asked.current;
    if (why !== "font" && words === before.words) {
      if (room === before.room) return;
      if (why === "rendered") {
        // Another room is for the observer, which speaks before the paint too. Asked for here, a text
        // that brings a scrollbar and loses it again would render until React gives up.
        if (mine && (width < before.width || height < before.height)) {
          lost.current = { room: before.room, at: performance.now() };
        }
        return;
      }
      // The smaller of two sizes that lead to each other is the one that fits both ways.
      if (room === lost.current.room && performance.now() - lost.current.at < SWING) return;
    }
    const next = measure(at.text, at.box, { min, max, lines, by });
    // Hidden, or empty: the last size stays, and the next change asks again.
    if (!next) return;
    asked.current = { words, room, width, height };
    const last = shown.current;
    if (last && last.size === next.size && last.fits === next.fits && last.share === next.share) {
      return;
    }
    shown.current = next;
    drawn.current = true;
    if (why === "rendered") setFit(next);
    else flushSync(() => setFit(next));
  });

  // After every render, since any may have brought another text or another element.
  useIsomorphicLayoutEffect(() => {
    const element = text.current;
    const box = ownBox.current ?? element?.parentElement ?? null;
    const before = watched.current;
    if (before?.text !== element || before?.box !== box) {
      before?.stop();
      watched.current = null;
      asked.current = nothingAsked;
      if (element && box) {
        const stopSize = observeSize(box, () => check("changed"), { box: "content-box" });
        // A clock in the text, or a page translator, changes it without this component.
        const words =
          typeof MutationObserver === "undefined"
            ? undefined
            : new MutationObserver(() => check("changed"));
        words?.observe(element, { characterData: true, childList: true, subtree: true });
        const { fonts } = element.ownerDocument;
        const onFonts = () => check("font");
        // Safari says when fonts begin to load and never when they are done, but it keeps `ready`.
        const onLoading = () => void fonts?.ready?.then(onFonts);
        if (fonts?.status === "loading") onLoading();
        fonts?.addEventListener?.("loading", onLoading);
        fonts?.addEventListener?.("loadingdone", onFonts);
        watched.current = {
          text: element,
          box,
          stop: () => {
            stopSize();
            words?.disconnect();
            fonts?.removeEventListener?.("loading", onLoading);
            fonts?.removeEventListener?.("loadingdone", onFonts);
          },
        };
      }
    }
    check("rendered");
  });
  useIsomorphicLayoutEffect(
    () => () => {
      watched.current?.stop();
      watched.current = null;
    },
    [],
  );

  const tell = useStableCallback((fit: TextFit) => onFit?.(fit));
  const size = fit?.size ?? null;
  const fits = fit?.fits ?? true;
  useEffect(() => {
    if (size !== null) tell({ size, fits });
  }, [size, fits, tell]);

  // A little small rather than a little large: then the last word doesn't fall onto a second line.
  const share = fit ? fit.share : words ? 90 / widthOf(words) : null;
  const upTo = max === "inherit" ? "1em" : rem(max);
  const from = max === "inherit" || min <= max ? rem(min) : upTo;
  const guess = fluid && share ? percent(share) : undefined;
  const fontSize = guess
    ? // min() inside, and not clamp(): of the two limits the upper one has the last word.
      `min(${upTo}, max(${from}, ${guess}))`
    : rem(size ?? (max === "inherit" ? min : Math.min(min, max)));

  return {
    ref: useCallback((element: HTMLElement | null) => {
      text.current = element;
    }, []),
    boxRef: useCallback((element: HTMLElement | null) => {
      ownBox.current = element;
    }, []),
    size,
    fontSize,
    fits,
  };
}
