"use client";

import { type RefObject, useCallback, useMemo, useRef } from "react";
import { mediaStore } from "../lib/media-store.js";
import { type TextRect, textRects } from "../lib/text-rects.js";
import { useAttach } from "./use-attach.js";

export interface TextOverlay {
  /**
   * Lays a copy over each line, word or letter, hides the text below them, and returns the copies in
   * reading order for you to animate. Call it before the paint that should show them. None come when
   * there is nothing to cover or the text has to stay: then show it as it is.
   */
  cover: (by: "line" | "word" | "letter") => HTMLElement[];
  /** Shows the text and takes the copies away. Call it when the motion ends. */
  uncover: () => void;
}

/**
 * Paper has other lines than the copies were measured on. Forced colours would show the text beside
 * its copies.
 */
const uncovered = ["print", "(forced-colors: active)"];

/** So many copies move without a jerk on a phone. */
const MOST = 400;

/** Where the first letter in a range stands. */
function firstLetter(range: Range): DOMRect | undefined {
  const { startContainer: node, startOffset, endContainer, endOffset } = range;
  if (node.nodeType !== 3) return undefined;
  const last = node === endContainer ? endOffset : (node as Text).length;
  const probe = range.cloneRange();
  // Mostly the first one is it. A sign that only joins others has no box.
  for (let end = startOffset + 1; end <= last; end += 1) {
    probe.setEnd(node, end);
    // Chrome gives a letter that follows a drawn hyphen the hyphen's box as well, before its own.
    const box = [...probe.getClientRects()].filter(({ width }) => width > 0).at(-1);
    if (box) return box;
  }
  return undefined;
}

/** All of an element's text as a range that begins in it. */
function textRange(element: HTMLElement): Range | undefined {
  const page = element.ownerDocument;
  const first = page.createTreeWalker(element, 4 /* NodeFilter.SHOW_TEXT */).nextNode();
  if (!first) return undefined;
  const range = page.createRange();
  range.selectNodeContents(element);
  range.setStart(first, 0);
  return range;
}

/** What the page would find twice, or a key would reach. */
function strip(element: Element): void {
  for (const name of ["id", "name", "for", "autofocus"]) element.removeAttribute(name);
  // A link keeps its address, or it would lose the colour that a page gives its links.
  if (element.matches("a,button,input,select,textarea,summary,[tabindex],[contenteditable]")) {
    element.setAttribute("tabindex", "-1");
  }
  element.removeAttribute("contenteditable");
}

/** The piece with the elements around it inside `text`, which make it bold or a link. */
function copyOf({ range }: TextRect, text: HTMLElement): HTMLElement {
  let content: Node = range.cloneContents();
  const { commonAncestorContainer: common } = range;
  let around = common.nodeType === 1 ? (common as Element) : common.parentElement;
  for (; around && around !== text; around = around.parentElement) {
    const shell = around.cloneNode(false) as Element;
    shell.append(content);
    content = shell;
  }
  const copy = text.ownerDocument.createElement("span");
  copy.append(content);
  for (const element of copy.querySelectorAll("*")) strip(element);
  return copy;
}

/** Lays the copies over the pieces, all measured before anything is written, to within a pixel's part. */
function lay(pieces: TextRect[], text: HTMLElement, layer: HTMLElement, by: string): HTMLElement[] {
  const { direction, whiteSpace, textAlign } = getComputedStyle(text);
  const space = /^(pre|pre-wrap|break-spaces)$/.test(whiteSpace) ? "pre" : "nowrap";
  const wanted = pieces.map(({ range }) => firstLetter(range));
  const copies = pieces.map((piece, i) => {
    const copy = copyOf(piece, text);
    const next = pieces[i + 1];
    // The browser drew a hyphen here, which text that isn't broken lacks.
    if (next && next.line !== piece.line && piece.text.endsWith("\u00ad")) copy.append("-");
    copy.style.cssText = `position:absolute;display:inline-block;left:${piece.x}px;top:${piece.y}px;width:max-content;white-space:${space};text-indent:0;text-align:start;direction:${direction}`;
    return copy;
  });
  layer.append(...copies);

  // A copy's text begins below the copy's edge, by what the line's height adds to the letters', and the
  // layer needn't begin where the text does. So look where each has landed.
  const drawn = layer.getBoundingClientRect().width / layer.offsetWidth;
  const scale = Number.isFinite(drawn) && Math.abs(drawn - 1) > 0.01 ? drawn : 1;
  const moves = copies.map((copy, i) => {
    const range = textRange(copy);
    const is = range && firstLetter(range);
    const to = wanted[i];
    return is && to
      ? { x: (to.left - is.left) / scale, y: (to.top - is.top) / scale, width: copy.offsetWidth }
      : undefined;
  });
  copies.forEach((copy, i) => {
    const move = moves[i];
    const piece = pieces[i];
    if (!move || !piece) return;
    copy.style.left = `${piece.x + move.x}px`;
    copy.style.top = `${piece.y + move.y}px`;
    const gaps = piece.text.split(/\s+/).length - 1;
    if (by === "line" && textAlign === "justify" && gaps > 0 && piece.width - move.width > 1) {
      copy.style.wordSpacing = `calc(${getComputedStyle(text).wordSpacing} + ${(piece.width - move.width) / gaps}px)`;
    }
  });
  return copies;
}

/**
 * Moves copies of a text's lines, words or letters while the text itself stays in the page as it is:
 * one text for screen readers, selecting, translating and searching, with its kerning and its links.
 *
 * `ref` is the text, `layerRef` an empty layer after it, beside it and not in it. Both stand in an
 * element with `relative` that has the font and the colour, which the copies inherit:
 *
 * ```tsx
 * <span className="relative">
 *   <span ref={text}>{children}</span>
 *   <span ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 select-none" />
 * </span>
 * ```
 *
 * The hook uncovers the text by itself when its size, its words or its font change, when the focus
 * comes into it, for paper and forced colours, and when it unmounts. A copy's own animation may then still end: `uncover` again
 * does nothing. A gradient that is clipped to the text isn't inherited.
 */
export function useTextOverlay(
  ref: RefObject<HTMLElement | null>,
  layerRef: RefObject<HTMLElement | null>,
): TextOverlay {
  /** Takes back what `cover` has done. */
  const undo = useRef<(() => void) | null>(null);

  const uncover = useCallback(() => {
    undo.current?.();
    undo.current = null;
  }, []);

  const cover = useCallback(
    (by: "line" | "word" | "letter"): HTMLElement[] => {
      uncover();
      const text = ref.current;
      const layer = layerRef.current;
      const view = text?.ownerDocument.defaultView;
      if (!text || !layer || !view) return [];
      if (uncovered.some((query) => view.matchMedia?.(query).matches)) return [];
      // A hidden focus helps nobody.
      if (text.matches(":focus-within")) return [];
      let way = by;
      let pieces = textRects(text, way);
      if (pieces.length > MOST) {
        way = "line";
        pieces = textRects(text, way);
      }
      if (pieces.length === 0) return [];

      layer.setAttribute("inert", "");
      const copies = lay(pieces, text, layer, way);
      const { opacity } = text.style;
      // Never 0: browsers wouldn't count the text as painted until the end.
      text.style.opacity = "0.002";

      const { fonts } = text.ownerDocument;
      const words = new MutationObserver(uncover);
      words.observe(text, { childList: true, characterData: true, subtree: true });
      const sizes = new Map<Element, string>();
      const size =
        typeof ResizeObserver === "undefined"
          ? undefined
          : new ResizeObserver((entries) => {
              for (const { target, contentRect } of entries) {
                const now = `${contentRect.width} ${contentRect.height}`;
                // The first call only says how large it is.
                if ((sizes.get(target) ?? now) !== now) return uncover();
                sizes.set(target, now);
              }
            });
      // The text may be inline, which has no size to an observer. The layer has that of what is around both.
      size?.observe(text);
      size?.observe(layer);
      fonts?.addEventListener("loadingdone", uncover);
      text.addEventListener("focusin", uncover);
      const media = uncovered.map((query) => mediaStore(query).subscribe(uncover));

      undo.current = () => {
        words.disconnect();
        size?.disconnect();
        fonts?.removeEventListener("loadingdone", uncover);
        text.removeEventListener("focusin", uncover);
        for (const unsubscribe of media) unsubscribe();
        text.style.opacity = opacity;
        if (!text.getAttribute("style")) text.removeAttribute("style");
        layer.replaceChildren();
      };
      return copies;
    },
    [ref, layerRef, uncover],
  );

  // Another element, or none, has nothing under its copies.
  const attach = useCallback(() => uncover, [uncover]);
  useAttach(ref, attach);
  useAttach(layerRef, attach);

  return useMemo(() => ({ cover, uncover }), [cover, uncover]);
}
