import {
  type ClipboardEvent,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useState,
} from "react";
import { useStableCallback } from "../hooks/use-stable-callback.js";
import type { VirtualRow } from "../hooks/use-virtual-rows.js";
import { letterOf } from "./key-letter.js";

/*
 * Marking and copying in a Log Viewer. A long log has only the lines near the view in the page, so the
 * lines at both ends of what is marked stay there, and those between them come from the log itself.
 */

/** The ids of the lines at both ends of what is marked. Without one it reaches beyond the log. */
export interface MarkedLines {
  from: string | undefined;
  to: string | undefined;
  /** Only a place that was pressed, from which a press with Shift marks. */
  isEmpty: boolean;
}

/** What is marked, if it touches the box. */
function rangeIn(box: HTMLElement | null): Range | undefined {
  const selection = box?.ownerDocument.getSelection();
  if (!box || !selection?.rangeCount) return undefined;
  const range = selection.getRangeAt(0);
  return range.intersectsNode(box) ? range : undefined;
}

/** Which of the drawn rows holds an end of the range, or -1 when it lies outside all of them. */
function rowOf(box: HTMLElement, node: Node): number {
  const rows = box.firstElementChild;
  let row: Node | null = node;
  while (row && row.parentNode !== rows) row = row.parentNode;
  return row && rows ? Array.prototype.indexOf.call(rows.children, row) : -1;
}

/** Follows what is marked in the box. It is `null` while nothing in it was even pressed. */
export function useMarked(
  box: RefObject<HTMLElement | null>,
  /** The rows as they were drawn last. */
  items: RefObject<readonly VirtualRow[]>,
): MarkedLines | null {
  const [marked, setMarked] = useState<MarkedLines | null>(null);
  const look = useStableCallback(() => {
    const element = box.current;
    const range = rangeIn(element);
    const idAt = (node: Node) =>
      items.current?.[rowOf(element as HTMLElement, node)]?.key as string | undefined;
    const next = range && {
      from: idAt(range.startContainer),
      to: idAt(range.endContainer),
      isEmpty: range.collapsed,
    };
    setMarked((last) =>
      last?.from === next?.from && last?.to === next?.to && last?.isEmpty === next?.isEmpty
        ? last
        : (next ?? null),
    );
  });
  useEffect(() => {
    document.addEventListener("selectionchange", look);
    return () => document.removeEventListener("selectionchange", look);
  }, [look]);
  return marked;
}

/** Ctrl or Cmd with A marks the log, and not the page round it. */
export function selectAll(event: KeyboardEvent<HTMLElement>): void {
  const { currentTarget: box, target } = event;
  if (target !== box || !(event.ctrlKey || event.metaKey) || letterOf(event) !== "a") return;
  event.preventDefault();
  box.ownerDocument.getSelection()?.selectAllChildren(box);
}

const parts = ["time", "level", "source", "text"];

/** The marked part of a line at one end of the range. `whole` is its text, with what is folded away. */
function partOf(range: Range, row: Element | undefined, whole: string): string {
  return parts
    .map((name) => {
      const part = row?.querySelector(`[data-slot=log-viewer-${name}]`);
      if (!part || !range.intersectsNode(part)) return "";
      const own = part.ownerDocument.createRange();
      own.selectNodeContents(part);
      // Whether any of it is left behind the mark: its end may stand in the last letter or after it.
      const left = own.cloneRange();
      let isCut = false;
      if (range.compareBoundaryPoints(Range.END_TO_END, own) < 0) {
        left.setStart(range.endContainer, range.endOffset);
        isCut = left.toString() !== "";
        own.setEnd(range.endContainer, range.endOffset);
      }
      if (range.compareBoundaryPoints(Range.START_TO_START, own) > 0) {
        own.setStart(range.startContainer, range.startOffset);
      }
      const text = own.toString();
      if (name === "level") return text.toUpperCase();
      // Marked up to the sign that stands for the rest: the rest is meant as well.
      const shown = (part.textContent ?? "").length;
      const isFolded = name === "text" && !isCut && shown > 0 && part.textContent !== whole;
      return isFolded && text ? text.slice(0, -1) + whole.slice(shown - 1) : text;
    })
    .filter(Boolean)
    .join(" ");
}

export interface CopiedLog {
  items: readonly VirtualRow[];
  count: number;
  /** A whole line as it is read, and its text alone. */
  lineAt: (row: number) => string;
  textAt: (row: number) => string;
}

/** Writes the marked lines to the clipboard, one below the other, also those that aren't drawn. */
export function copyMarked(event: ClipboardEvent<HTMLElement>, log: CopiedLog): void {
  const box = event.currentTarget;
  const range = rangeIn(box);
  // Marked beyond the box, on the page: that is the browser's to copy.
  if (!range || range.collapsed || !box.contains(range.commonAncestorContainer)) return;
  const rows = box.firstElementChild?.children;
  const start = rowOf(box, range.startContainer);
  const end = rowOf(box, range.endContainer);
  const first = log.items[start]?.index ?? 0;
  const last = log.items[end]?.index ?? log.count - 1;
  const lines: string[] = [];
  for (let row = first; row <= last; row += 1) {
    const at = row === first && start >= 0 ? start : row === last ? end : -1;
    const line = at < 0 ? log.lineAt(row) : partOf(range, rows?.[at], log.textAt(row));
    // A line that is marked by a press three times ends at the very start of the next.
    if (line || at < 0) lines.push(line);
  }
  // Within the details or a button.
  if (lines.length === 0) return;
  event.clipboardData.setData("text/plain", lines.join("\n"));
  event.preventDefault();
}
