"use client";

import {
  type KeyboardEvent,
  type RefObject,
  type UIEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  type WheelEvent,
} from "react";
import { useStableCallback } from "../hooks/use-stable-callback.js";
import { type LogEntry, type LogLevel, parseLogLine } from "./log-viewer-data.js";
import { lineText } from "./log-viewer-line.js";
import type { LogToolbarLabels } from "./log-viewer-toolbar.js";

/*
 * What a Log Viewer does besides drawing: its words, following the end and saying new errors.
 */

export interface LogViewerLabels extends LogToolbarLabels {
  /** The word in front of a line. Default "Debug", "Info", "Warn" and "Error". */
  level: (level: LogLevel) => string;
  /** Default "No lines yet". */
  empty: string;
  /** Default "All lines are hidden by the filter". */
  allHidden: string;
  /** Default "1,204 older lines were dropped". `count` is written already. */
  dropped: (count: string, number: number) => string;
  /** Default "312 lines hidden". */
  hidden: (count: string, number: number) => string;
  /** Default "Paused, 40 lines wait", and "Paused" for none. */
  paused: (count: string, number: number) => string;
  /** The button that goes to the end. Default "128 new lines". */
  newLines: (count: string, number: number) => string;
  /** Default "Load older lines". */
  older: string;
  /** Default "Couldn't load older lines". */
  olderFailed: string;
  /** Default "Show all 100,000 letters". */
  showAll: (letters: string) => string;
  /** Default "Show 12 more lines". */
  unfold: (lines: string, count: number) => string;
  /** Default "Show less". */
  showLess: string;
  /** Default "Details". */
  details: string;
  /** Said for new errors while `live`. Default "Error: …", and "3 errors, the last: …". */
  errors: (count: number, last: string) => string;
}

const lines = (number: number) => (number === 1 ? "line" : "lines");

export const logWords: LogViewerLabels = {
  search: "Search the log",
  hits: (current, total) => `${current} of ${total}`,
  noHits: "No hits",
  previousHit: "Previous hit",
  nextHit: "Next hit",
  levels: "Levels",
  wrap: "Wrap lines",
  pause: "Pause",
  follow: "Follow",
  download: "Download",
  level: (level) => `${level.charAt(0).toUpperCase()}${level.slice(1)}`,
  empty: "No lines yet",
  allHidden: "All lines are hidden by the filter",
  dropped: (count, number) =>
    `${count} older ${lines(number)} ${number === 1 ? "was" : "were"} dropped`,
  hidden: (count, number) => `${count} ${lines(number)} hidden`,
  paused: (count, number) =>
    number === 0
      ? "Paused"
      : `Paused, ${count} ${lines(number)} ${number === 1 ? "waits" : "wait"}`,
  newLines: (count, number) => `${count} new ${lines(number)}`,
  older: "Load older lines",
  olderFailed: "Couldn’t load older lines",
  showAll: (letters) => `Show all ${letters} letters`,
  unfold: (count, number) => `Show ${count} more ${lines(number)}`,
  showLess: "Show less",
  details: "Details",
  errors: (count, last) => (count === 1 ? `Error: ${last}` : `${count} errors, the last: ${last}`),
};

/** Texts become entries once, and keep their ids when older ones are dropped. */
export function useEntries(
  given: readonly (LogEntry | string)[],
  dropped: number,
): readonly LogEntry[] {
  const [known] = useState(() => new Map<string, { line: string; entry: LogEntry }>());
  return useMemo(
    () =>
      given.map((line, index) => {
        if (typeof line !== "string") return line;
        const id = `line-${dropped + index}`;
        let found = known.get(id);
        if (found?.line !== line) {
          found = { line, entry: { ...parseLogLine(line), id } };
          known.set(id, found);
        }
        return found.entry;
      }),
    [given, dropped, known],
  );
}

/** This near the end, in px, counts as there. */
const NEAR = 8;

/**
 * The handlers of the box that tell the reader's way up from the box's own: scrolling up lets the end
 * go, coming back to it follows again.
 */
export function useFollowing(setFollow: (follow: boolean) => void, toEnd: () => void) {
  const seen = useRef({ top: 0, height: 0, acted: Number.NEGATIVE_INFINITY });
  const acted = () => {
    seen.current.acted = performance.now();
  };
  return {
    onScroll: (event: UIEvent<HTMLElement>) => {
      const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
      const { top, height, acted: at } = seen.current;
      seen.current = { top: scrollTop, height: scrollHeight, acted: at };
      if (scrollHeight - clientHeight - scrollTop <= NEAR) {
        if (scrollTop > top) setFollow(true);
      } else if (scrollTop < top && (scrollHeight === height || performance.now() - at < 500)) {
        setFollow(false);
      }
    },
    onWheel: (event: WheelEvent<HTMLElement>) => {
      acted();
      // At once: a line that comes before the scrolling does would pull the reader back.
      if (event.deltaY < 0 && !event.ctrlKey && event.currentTarget.scrollTop > 0) setFollow(false);
    },
    onPointerDown: acted,
    onTouchMove: acted,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return;
      acted();
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "End") {
        event.preventDefault();
        setFollow(true);
        toEnd();
      } else if (["ArrowUp", "PageUp", "Home"].includes(event.key)) {
        if (event.currentTarget.scrollTop > 0) setFollow(false);
      }
    },
  };
}

/** Whether text in the box is marked. It isn't moved then. */
export function useSelecting(box: RefObject<HTMLElement | null>): boolean {
  const [selecting, setSelecting] = useState(false);
  useEffect(() => {
    const look = () => {
      const element = box.current;
      const selection = element?.ownerDocument.getSelection();
      setSelecting(
        Boolean(
          element &&
            selection &&
            !selection.isCollapsed &&
            selection.rangeCount > 0 &&
            selection.getRangeAt(0).intersectsNode(element),
        ),
      );
    };
    document.addEventListener("selectionchange", look);
    return () => document.removeEventListener("selectionchange", look);
  }, [box]);
  return selecting;
}

/** Errors are said at most this often, in milliseconds. */
const CALM = 5000;

/** Tells of the errors among new lines, together and not more often than every five seconds. */
export function useErrorSpeech(
  entries: readonly LogEntry[],
  live: boolean,
  tell: (count: number, last: string) => void,
): void {
  const errors = useRef({ last: entries.at(-1)?.id, count: 0, text: "", said: -CALM });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = useStableCallback(() => {
    timer.current = undefined;
    const state = errors.current;
    if (!state.count) return;
    tell(state.count, state.text);
    state.count = 0;
    state.said = Date.now();
  });
  useEffect(() => {
    const state = errors.current;
    let from = entries.length - 1;
    while (from >= 0 && entries[from]?.id !== state.last) from -= 1;
    state.last = entries.at(-1)?.id;
    if (!live) return;
    for (const entry of entries.slice(from + 1)) {
      if (entry.level !== "error") continue;
      state.count += 1;
      state.text = lineText(entry).plain.slice(0, 200);
    }
    if (state.count && timer.current === undefined) {
      timer.current = setTimeout(say, Math.max(0, state.said + CALM - Date.now()));
    }
  }, [entries, live, say]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );
}
