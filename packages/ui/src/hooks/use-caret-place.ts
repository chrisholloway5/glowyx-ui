"use client";

import { type RefObject, useMemo } from "react";

export interface CaretAnchor {
  /** The place of the caret, or of the whole field while the caret isn't in it. */
  getBoundingClientRect: () => DOMRect;
  /** The field, whose scrolling moves the caret too. */
  readonly contextElement: Element | undefined;
}

export interface UseCaretPlaceReturn {
  /**
   * Where the caret stands in the window: a box without a width, as high as the letters. In an input or a
   * textarea `at` asks for the place before that letter instead. `null` when there is no caret in it, in a
   * password, and in an input that nobody writes in, such as a date.
   */
  getRect: (at?: number) => DOMRect | null;
  /** For the `anchor` of a popover, which then opens at the caret. */
  anchor: CaretAnchor;
}

type Field = HTMLInputElement | HTMLTextAreaElement;

/** All that moves a letter. */
const COPIED = [
  "direction",
  "fontFamily",
  "fontFeatureSettings",
  "fontKerning",
  "fontOpticalSizing",
  "fontSize",
  "fontSizeAdjust",
  "fontStretch",
  "fontStyle",
  "fontVariant",
  "fontVariationSettings",
  "fontWeight",
  "hyphens",
  "letterSpacing",
  "lineBreak",
  "lineHeight",
  "overflowWrap",
  "tabSize",
  "textAlign",
  "textAlignLast",
  "textIndent",
  "textRendering",
  "textTransform",
  "unicodeBidi",
  "wordBreak",
  "wordSpacing",
] as const;

/** The inputs that people write in. A password's dots differ, and nobody may write it into the page. */
const WRITTEN = /^(text|search|url|tel|email|number|textarea)$/;

const isField = (element: HTMLElement): element is Field =>
  /^(input|textarea)$/.test(element.localName);

function caretOf({ value, selectionStart, selectionEnd, selectionDirection }: Field) {
  // An email or a number field doesn't say: mostly people are at its end.
  return (selectionDirection === "backward" ? selectionStart : selectionEnd) ?? value.length;
}

const px = (value: string) => Number.parseFloat(value) || 0;

/** Hebrew, Arabic and their neighbours. */
const RTL = /[\u0590-\u08ff\ufb1d-\ufefc]/;

/**
 * The browser tells nobody where a letter of a field stands. So the same text is laid out once more, in a
 * box that is as wide and is gone again before anything is painted.
 */
function placeInField(field: Field, at: number): DOMRect {
  const { ownerDocument: page, value } = field;
  const style = getComputedStyle(field);
  const isInput = field.localName === "input";
  // Browsers disagree on whether the padding of an input is a part of its clientWidth.
  const inner = (whole: string, ...edges: string[]) =>
    px(whole) -
    (style.boxSizing === "border-box" ? edges.reduce((sum, edge) => sum + px(edge), 0) : 0);
  const { borderLeftWidth, borderRightWidth, paddingLeft, paddingRight } = style;
  // That of a textarea leaves out its scrollbar, and the part of a pixel that it may have.
  const width = isInput
    ? inner(style.width, borderLeftWidth, borderRightWidth, paddingLeft, paddingRight)
    : field.clientWidth -
      px(paddingLeft) -
      px(paddingRight) +
      (style.boxSizing === "border-box" ? px(style.width) - field.offsetWidth : 0);

  const mirror = page.createElement("div");
  // What the page says of its divs isn't meant for this one, and would move the letters.
  mirror.style.all = "initial";
  for (const name of COPIED) mirror.style[name] = style[name];
  Object.assign(mirror.style, {
    display: "block",
    left: "0",
    position: "fixed",
    top: "0",
    visibility: "hidden",
    webkitTextSizeAdjust: "100%",
    // A textarea with wrap="off" breaks no lines.
    whiteSpace: isInput ? "pre" : style.whiteSpace,
    width: `${width}px`,
  });
  // The same letters have other shapes in Japanese and in Chinese.
  mirror.lang = field.closest<HTMLElement>("[lang]")?.lang ?? "";
  // The one line of an input stands in the middle.
  if (isInput) {
    const { borderBottomWidth, borderTopWidth, height, paddingBottom, paddingTop } = style;
    mirror.style.lineHeight = `${inner(height, borderTopWidth, borderBottomWidth, paddingTop, paddingBottom)}px`;
  }

  // The rest of the line is there as well: a word that doesn't fit goes to the next line as a whole, and
  // the caret with it. The end of a line has no place of its own, so it gets a letter without a width.
  const [rest = ""] = value.slice(at).split("\n", 1);
  const letters = page.createTextNode(`${value.slice(0, at)}${rest || "\u200b"}`);
  mirror.append(letters);
  // Beside the field in a shadow root, as its fonts may only be known there.
  const root = field.getRootNode();
  (root instanceof ShadowRoot ? root : page.body).append(mirror);
  const outer = mirror.getBoundingClientRect();
  // Between two letters of one text: an element there would part a ligature, or letters that join.
  const caret = page.createRange();
  caret.setStart(letters, Math.min(at, value.length));
  // Where a line was broken there are two places, and the caret stands at the second.
  let place = [...(caret.getClientRects?.() ?? [])].at(-1) ?? outer;
  // Firefox takes the beginning of a line for the end of the one before.
  const isFirst = at === 0 || value[at - 1] === "\n";
  if (isFirst || style.direction === "rtl" || RTL.test(value)) {
    // Where the two directions meet there are two as well. The caret stands at the one of the line's own
    // direction, and so does an element. It parts letters that join, so a small step doesn't count.
    const mark = page.createElement("span");
    mark.style.unicodeBidi = "isolate";
    caret.insertNode(mark);
    const [other] = mark.getClientRects();
    const isElsewhere =
      other &&
      Math.abs(other.top - place.top) < 1 &&
      Math.abs(other.left - place.left) > place.height * 0.6;
    if (other && (isFirst || isElsewhere)) place = other;
  }
  mirror.remove();

  const x = place.left - outer.left - field.scrollLeft;
  const y = place.top - outer.top - field.scrollTop;
  const left = isInput ? px(borderLeftWidth) : field.clientLeft;
  const top = isInput ? px(style.borderTopWidth) : field.clientTop;
  const box = field.getBoundingClientRect();
  // A page may be drawn larger or smaller by a transform.
  const scale = box.width / field.offsetWidth || 1;
  return new DOMRect(
    box.left + (left + px(paddingLeft) + x) * scale,
    box.top + (top + px(style.paddingTop) + y) * scale,
    0,
    place.height * scale,
  );
}

/** The boxes of a text, or of something else in the line, such as the name of a person. */
function boxesOf(node: Node): DOMRect[] {
  if (node.nodeType === Node.ELEMENT_NODE) {
    const element = node as Element;
    const isInLine =
      element.localName !== "br" && getComputedStyle(element).display.startsWith("inline");
    return isInLine ? [...element.getClientRects()] : [];
  }
  const range = (node.ownerDocument as Document).createRange();
  range.selectNode(node);
  return [...(range.getClientRects?.() ?? [])];
}

function placeInEditor(editor: HTMLElement): DOMRect | null {
  const root = editor.getRootNode() as Document;
  // Chrome keeps the selection of a shadow root to itself.
  const selection = root.getSelection?.() ?? editor.ownerDocument.getSelection();
  const node = selection?.focusNode;
  if (!selection || !node || !editor.contains(node)) return null;
  const at = selection.focusOffset;
  const isText = node.nodeType === Node.TEXT_NODE;
  const isRtl =
    getComputedStyle((isText ? node.parentElement : node) as Element).direction === "rtl";
  /** Where a letter begins, or where something else in the line begins or ends. */
  const edgeOf = ({ left, right, top, height }: DOMRect, isEnd = false) =>
    new DOMRect(isEnd === isRtl ? left : right, top, 0, height);

  if (isText) {
    const text = node.nodeValue ?? "";
    const range = editor.ownerDocument.createRange();
    range.setStart(node, at);
    const isBroken = text[at - 1] === "\n";
    // After a break the browsers disagree, or say nothing. What follows has a place in all of them. A break
    // that nothing follows makes no new line.
    if (isBroken && at < text.length) range.setEnd(node, at + 1);
    else if (isBroken && node.nextSibling) range.selectNode(node.nextSibling);
    else if (isBroken) range.setStart(node, at - 1);
    const rect = [...(range.getClientRects?.() ?? [])].at(isBroken ? 0 : -1);
    if (rect) return edgeOf(rect);
  } else {
    for (const isEnd of [true, false]) {
      const beside = node.childNodes[isEnd ? at - 1 : at];
      const box = beside && boxesOf(beside).at(isEnd ? -1 : 0);
      if (box) return edgeOf(box, isEnd);
    }
  }

  // An empty line has no letter to go by, only its break, or itself.
  const inside = node.childNodes[at] ?? node;
  const line = (
    inside.nodeType === Node.ELEMENT_NODE ? inside : inside.parentElement
  ) as HTMLElement;
  const box = line.getBoundingClientRect();
  if (line.localName === "br") return new DOMRect(box.left, box.top, 0, box.height);
  const style = getComputedStyle(line);
  const size = px(style.fontSize) * 1.2;
  const padding = px(isRtl ? style.paddingRight : style.paddingLeft);
  return new DOMRect(
    isRtl ? box.right - line.clientLeft - padding : box.left + line.clientLeft + padding,
    box.top + line.clientTop + px(style.paddingTop),
    0,
    size,
  );
}

/**
 * Tells where the caret stands on the screen in an input, a textarea or an element with
 * `contenteditable`, to open a list of commands or people right there.
 *
 * It measures when it is asked and keeps nothing, so nothing renders while people type. Ask in an event or
 * an effect, never while rendering.
 */
export function useCaretPlace(ref: RefObject<HTMLElement | null>): UseCaretPlaceReturn {
  return useMemo(() => {
    const getRect = (at?: number) => {
      const element = ref.current;
      if (!element?.isConnected) return null;
      if (!isField(element)) return placeInEditor(element);
      if (!WRITTEN.test(element.type)) return null;
      return placeInField(element, at ?? caretOf(element));
    };
    return {
      getRect,
      anchor: {
        getBoundingClientRect: () =>
          getRect() ?? ref.current?.getBoundingClientRect() ?? new DOMRect(),
        get contextElement() {
          return ref.current ?? undefined;
        },
      },
    };
  }, [ref]);
}
