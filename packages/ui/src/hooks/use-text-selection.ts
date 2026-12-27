"use client";

import { type RefObject, useCallback, useState } from "react";
import { partIn, textOfRange } from "../lib/marked-text.js";
import { useAttach } from "./use-attach.js";

export interface UseTextSelectionOptions {
  /**
   * A selection of fewer characters than this is ignored. Spaces at its ends don't count. Default `1`.
   */
  minLength?: number | undefined;
  /** `false` listens to nothing and answers `null`. Default `true`. */
  enabled?: boolean | undefined;
}

export interface TextSelection {
  /** The selected words that are inside the element, with a line break between blocks. */
  text: string;
  /**
   * The last line of the selection. Put it in the `anchor` prop of a PopoverContent, and the bar stays
   * beside the words while the page scrolls.
   */
  anchor: { getBoundingClientRect(): DOMRect; contextElement: Element };
  /** Where the words stand, for reading more from it. */
  range: Range;
  /** Clears the selection in the page, and the answer with it. */
  clear(): void;
}

/** How long the keyboard rests before a selection counts, and a finger after it is lifted, in milliseconds. */
const REST = 300;

/** What somebody types into has a selection of its own. */
const field = "input,textarea,select,[contenteditable]:not([contenteditable=false])";

function wordsIn(element: Element, selection: Selection | null) {
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const whole = selection.getRangeAt(0);
  const { commonAncestorContainer: around } = whole;
  const box = around.nodeType === 1 ? (around as Element) : around.parentElement;
  if (box?.closest(field)) return null;
  const range = partIn(whole, element);
  return range && { range, text: textOfRange(range) };
}

/** The last line of a range. Where a selection ends before the first letter of a line, that is empty. */
function lastLine(range: Range): DOMRect {
  const lines = [...range.getClientRects()].filter(({ width }) => width > 0);
  return lines.reduce(
    (last, line) => (line.bottom > last.bottom ? line : last),
    lines[0] ?? range.getBoundingClientRect(),
  );
}

/** The element nearest to the words: what a popup watches is the boxes round it. */
const boxOf = ({ startContainer: node }: Range) =>
  node.nodeType === 1 ? (node as Element) : (node.parentElement as Element);

const anchorOf = (range: Range): TextSelection["anchor"] => ({
  getBoundingClientRect: () => lastLine(range),
  contextElement: boxOf(range),
});

/**
 * The text selected inside an element, and where it stands, so that a small bar with "Quote" or
 * "Comment" can float beside the words.
 *
 * The browser tells of a selection at every letter of the drag, and a bar that follows it jumps about
 * under the finger. So the hook waits until the mouse is let go, or until a finger or the keyboard has
 * rested for 300 ms. It answers `null` while nothing in the element is selected, and on a server.
 *
 * For a bar that is ready made use AskSelection, and for an editor RichTextEditor.
 */
export function useTextSelection(
  ref: RefObject<HTMLElement | null>,
  { minLength = 1, enabled = true }: UseTextSelectionOptions = {},
): TextSelection | null {
  const [selection, setSelection] = useState<TextSelection | null>(null);

  const attach = useCallback(
    (element: HTMLElement) => {
      const page = element.ownerDocument;
      const stop = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let isDown = false;
      /** The words of the last answer and their edges, or `null` where that was `null`. */
      let known: readonly unknown[] | null = null;

      const read = () => {
        timer = undefined;
        const found = wordsIn(element, page.getSelection());
        if (!found || found.text.length < Math.max(1, minLength)) {
          known = null;
          setSelection(null);
          return;
        }
        const { text, range } = found;
        const { startContainer, startOffset, endContainer, endOffset } = range;
        const now = [text, startContainer, startOffset, endContainer, endOffset];
        if (known && now.every((part, at) => part === known?.[at])) return;
        known = now;
        setSelection({
          text,
          range,
          anchor: anchorOf(range),
          clear: () => {
            page.getSelection()?.removeAllRanges();
            known = null;
            setSelection(null);
          },
        });
      };
      const later = (ms: number) => {
        clearTimeout(timer);
        timer = setTimeout(read, ms);
      };

      const listen = <K extends keyof DocumentEventMap>(
        type: K,
        listener: (event: DocumentEventMap[K]) => void,
      ) => page.addEventListener(type, listener, { capture: true, signal: stop.signal });
      listen("pointerdown", () => {
        isDown = true;
        clearTimeout(timer);
        timer = undefined;
      });
      const up = ({ pointerType }: PointerEvent) => {
        isDown = false;
        // After the click: a press on the bar may take the selection away, and the bar needs it. The click
        // of a finger comes a while after it is lifted.
        later(pointerType === "touch" ? REST : 0);
      };
      listen("pointerup", up);
      listen("pointercancel", up);
      // A menu of the system keeps the end of a press to itself. The next move or key tells that it is over.
      listen("pointermove", (event) => {
        if (isDown && event.buttons === 0) up(event);
      });
      listen("keydown", () => {
        isDown = false;
      });
      listen("selectionchange", () => {
        if (!isDown) later(REST);
      });
      // Words that stand in a box that scrolls itself, without a paragraph between: a popup doesn't watch that one.
      listen("scroll", ({ target }) => {
        setSelection((now) =>
          now?.anchor.contextElement === target ? { ...now, anchor: anchorOf(now.range) } : now,
        );
      });
      // Words that are replaced take their selection with them, and not every browser tells of it.
      const changes = new MutationObserver(() => {
        if (known && !isDown && timer === undefined) read();
      });
      changes.observe(element, { childList: true, characterData: true, subtree: true });
      // Words may be selected already.
      later(0);

      return () => {
        stop.abort();
        changes.disconnect();
        clearTimeout(timer);
        setSelection(null);
      };
    },
    [minLength],
  );

  const target = {
    get current() {
      return enabled ? ref.current : null;
    },
  };
  useAttach(target, attach);

  return selection;
}
