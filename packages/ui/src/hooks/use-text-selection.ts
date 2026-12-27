"use client";

import { type RefObject, useCallback, useRef, useState } from "react";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseTextSelectionOptions {
  /**
   * A selection of fewer characters than this is ignored, spaces included. Default `1`.
   */
  minLength?: number | undefined;
  /** `false` listens to nothing and answers `null`. Default `true`. */
  enabled?: boolean | undefined;
}

export interface TextSelection {
  /** The words that are selected, only the part that is inside the element. */
  text: string;
  /**
   * The place of the end where the selection stopped, on its last line. Put it in the `anchor` prop
   * of a PopoverContent and the bar floats over the words and follows the page.
   */
  anchor: { getBoundingClientRect(): DOMRect };
  /** The selection itself, for reading more from it. */
  range: Range;
  /** Clears the selection in the page, and the answer with it. */
  clear(): void;
}

/** How long the keyboard rests before a selection counts, in milliseconds. */
const REST = 300;

/** The words of a selection, only the part inside `element`, or `null` when there are too few. */
function wordsIn(
  view: Window,
  element: HTMLElement,
  minLength: number,
): { text: string; range: Range } | null {
  const selection = view.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null;
  // Text in a field is the field's own, and the browser draws its own carets over it.
  for (let at: Node | null = selection.anchorNode; at; at = at.parentNode) {
    if (at.nodeName === "INPUT" || at.nodeName === "TEXTAREA") return null;
  }
  try {
    const whole = selection.getRangeAt(0);
    const range = whole.cloneRange();
    // A selection that begins or ends outside counts with the part inside only.
    if (!element.contains(range.startContainer)) range.setStart(element, 0);
    if (!element.contains(range.endContainer)) range.setEnd(element, element.childNodes.length);
    // React may have taken the words away since the last event: the range then points nowhere.
    if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) {
      return null;
    }
    const text = range.toString();
    return text.trim().length < minLength ? null : { text, range };
  } catch {
    return null;
  }
}

/**
 * The text selected inside an element, and where it stands, so that a small bar with "Quote" or
 * "Comment" can float over the words.
 *
 * The browser tells of a selection at every pixel of the drag, and a bar that follows it jumps about
 * under the finger, so the hook waits until the pointer is let go, or until the keyboard has rested
 * for 300 ms. It answers `null` while nothing in the element is selected, and on a server.
 *
 * For an editor use Rich Text Editor, which has its own bar.
 */
export function useTextSelection(
  ref: RefObject<HTMLElement | null>,
  { minLength = 1, enabled = true }: UseTextSelectionOptions = {},
): TextSelection | null {
  const [selection, setSelection] = useState<TextSelection | null>(null);
  /** The last selection that counted, so that the same words in the same place keep one object. */
  const last = useRef<{
    text: string;
    start: Node;
    startOffset: number;
    end: Node;
    endOffset: number;
  } | null>(null);

  const clear = useCallback(() => {
    last.current = null;
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }, []);

  const attach = useCallback(
    (element: HTMLElement) => {
      const view = element.ownerDocument.defaultView;
      if (!view) return;
      const stop = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let pressed = false;
      /** The last selection found while the pointer was down. */
      let pending: { text: string; range: Range } | null = null;

      const commit = (found: { text: string; range: Range } | null) => {
        pending = null;
        const known = last.current;
        // The same words in the same place: keep the object the bar is already holding.
        if (
          found &&
          known &&
          known.text === found.text &&
          known.start === found.range.startContainer &&
          known.startOffset === found.range.startOffset &&
          known.end === found.range.endContainer &&
          known.endOffset === found.range.endOffset
        ) {
          return;
        }
        if (!found) {
          last.current = null;
          setSelection(null);
          return;
        }
        const { range } = found;
        last.current = {
          text: found.text,
          start: range.startContainer,
          startOffset: range.startOffset,
          end: range.endContainer,
          endOffset: range.endOffset,
        };
        setSelection({
          text: found.text,
          range,
          // The place is read when it is asked for, never stored, so the bar follows the page.
          anchor: { getBoundingClientRect: () => range.getBoundingClientRect() },
          clear,
        });
      };

      const listen = (target: EventTarget, type: string, listener: () => void) =>
        target.addEventListener(type, listener, { capture: true, signal: stop.signal });

      const changed = () => {
        const found = wordsIn(view, element, minLength);
        if (pressed) {
          // A press on a button in the bar clears the selection in some browsers before the click
          // arrives, so the last one is kept until the press is over.
          if (found) pending = found;
          return;
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = undefined;
          commit(wordsIn(view, element, minLength));
        }, REST);
      };

      listen(view, "pointerdown", () => {
        pressed = true;
      });
      for (const type of ["pointerup", "pointercancel"]) {
        listen(view, type, () => {
          pressed = false;
          commit(pending ?? wordsIn(view, element, minLength));
        });
      }
      listen(view, "selectionchange", changed);

      return () => {
        stop.abort();
        clearTimeout(timer);
        last.current = null;
        setSelection(null);
      };
    },
    [minLength, clear],
  );

  const target = {
    get current() {
      return enabled ? ref.current : null;
    },
  };
  useAttach(target, attach);

  return selection;
}
