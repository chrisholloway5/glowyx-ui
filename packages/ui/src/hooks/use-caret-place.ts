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
   * textarea `at` asks for the place before that letter instead. `null` when there is no caret in it, and in a
   * password.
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
  "fontSize",
  "fontStretch",
  "fontStyle",
  "fontVariant",
  "fontWeight",
  "hyphens",
  "letterSpacing",
  "lineBreak",
  "lineHeight",
  "overflowWrap",
  "tabSize",
  "textAlign",
  "textIndent",
  "textTransform",
  "wordBreak",
  "wordSpacing",
] as const;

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
  for (const name of COPIED) mirror.style[name] = style[name];
  Object.assign(mirror.style, {
    left: "0",
    position: "fixed",
    top: "0",
    visibility: "hidden",
    whiteSpace: isInput ? "pre" : "pre-wrap",
    width: `${width}px`,
  });
  // The one line of an input stands in the middle.
  if (isInput) {
    const { borderBottomWidth, borderTopWidth, height, paddingBottom, paddingTop } = style;
    mirror.style.lineHeight = `${inner(height, borderTopWidth, borderBottomWidth, paddingTop, paddingBottom)}px`;
  }

  // All that follows is there as well: a word that doesn't fit goes to the next line as a whole, and the
  // caret with it. A break has no place of its own: what has no width stands before it.
  const [next = "\n"] = value.slice(at);
  const letter = next === "\n" ? "\u200b" : next;
  const mark = page.createElement("span");
  mark.textContent = letter;
  mirror.append(value.slice(0, at), mark, value.slice(next === "\n" ? at : at + next.length));
  // Beside the field in a shadow root, as its fonts may only be known there.
  const root = field.getRootNode();
  (root instanceof ShadowRoot ? root : page.body).append(mirror);
  const outer = mirror.getBoundingClientRect();
  const place = mark.getClientRects()[0] ?? outer;
  mirror.remove();

  // From right to left a letter begins on its right.
  const isRtl = RTL.test(letter) || (style.direction === "rtl" && !/[\p{L}\d]/u.test(letter));
  const x = (isRtl ? place.right : place.left) - outer.left - field.scrollLeft;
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

function placeInEditor(editor: HTMLElement): DOMRect | null {
  const root = editor.getRootNode() as Document;
  // Chrome keeps the selection of a shadow root to itself.
  const selection = root.getSelection?.() ?? editor.ownerDocument.getSelection();
  const node = selection?.focusNode;
  if (!selection || !node || !editor.contains(node)) return null;
  const range = editor.ownerDocument.createRange();
  range.setStart(node, selection.focusOffset);
  const caret = range.getClientRects?.()[0];
  if (caret) return caret;

  // An empty line has no letter to go by, only its break, or itself.
  const inside = node.childNodes[selection.focusOffset] ?? node;
  const line = (
    inside.nodeType === Node.ELEMENT_NODE ? inside : inside.parentElement
  ) as HTMLElement;
  const box = line.getBoundingClientRect();
  if (line.localName === "br") return new DOMRect(box.left, box.top, 0, box.height);
  const style = getComputedStyle(line);
  const isRtl = style.direction === "rtl";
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
      // Its dots differ from browser to browser, and nobody may write it into the page.
      if (element.type === "password") return null;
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
