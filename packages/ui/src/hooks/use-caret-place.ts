"use client";

import { type RefObject, useMemo } from "react";
import { type CaretField, placeInField, px } from "../lib/caret-in-field.js";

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

/** The inputs that people write in. A password's dots differ, and nobody may write it into the page. */
const WRITTEN = /^(text|search|url|tel|email|number|textarea)$/;

const isField = (element: HTMLElement): element is CaretField =>
  /^(input|textarea)$/.test(element.localName);

function caretOf({ value, selectionStart, selectionEnd, selectionDirection }: CaretField) {
  // An email or a number field doesn't say: mostly people are at its end.
  return (selectionDirection === "backward" ? selectionStart : selectionEnd) ?? value.length;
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
