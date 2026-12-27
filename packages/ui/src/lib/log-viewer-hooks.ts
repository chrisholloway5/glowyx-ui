import {
  type KeyboardEvent,
  type ReactNode,
  type UIEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  type WheelEvent,
} from "react";
import type { LogToolbarLabels } from "../components/ui/log-viewer-toolbar.js";
import { useAnnounce } from "../hooks/use-announce.js";
import { useAsyncAction } from "../hooks/use-async-action.js";
import { useStableCallback } from "../hooks/use-stable-callback.js";
import { type LogEntry, type LogLevel, parseLogLine } from "./log-viewer-data.js";
import { lineText } from "./log-viewer-line.js";

/*
 * What a Log Viewer does besides drawing: its words, following the end and saying new errors.
 */

export interface LogViewerLabels extends LogToolbarLabels {
  /** The word in front of a line. Default "Debug", "Info", "Warn" and "Error". */
  level: (level: LogLevel) => string;
  /** Default "No lines yet". */
  empty: string;
  /** Default "The chosen levels hide every line". */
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
  /** Said once they are there. Default "120 older lines loaded". */
  olderLoaded: (count: string, number: number) => string;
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
  allHidden: "The chosen levels hide every line",
  dropped: (count, number) =>
    `${count} older ${lines(number)} ${number === 1 ? "was" : "were"} dropped`,
  hidden: (count, number) => `${count} ${lines(number)} hidden`,
  paused: (count, number) =>
    number === 0
      ? "Paused"
      : `Paused, ${count} ${lines(number)} ${number === 1 ? "waits" : "wait"}`,
  newLines: (count, number) => `${count} new ${lines(number)}`,
  older: "Load older lines",
  olderLoaded: (count, number) => `${count} older ${lines(number)} loaded`,
  olderFailed: "Couldn’t load older lines",
  showAll: (letters) => `Show all ${letters} letters`,
  unfold: (count, number) => `Show ${count} more ${lines(number)}`,
  showLess: "Show less",
  details: "Details",
  errors: (count, last) => (count === 1 ? `Error: ${last}` : `${count} errors, the last: ${last}`),
};

type Given = readonly (LogEntry | string)[];

/** The lines as they were read last. The first one's number is the first part of the ids. */
interface Reading {
  given: Given;
  dropped: number;
  first: number;
  entries: readonly LogEntry[];
}

/** So many lines have to agree for a log to be the same one, only further on. */
const ENOUGH = 50;

/** By how many lines the log has moved: 3 when three are gone at its start, -3 when three came there. */
function movedBy(old: Given, next: Given, likely: number): number | undefined {
  const fits = (by: number) => {
    const from = Math.max(0, -by);
    const to = Math.min(next.length, old.length - by, from + ENOUGH);
    if (from >= to) return false;
    for (let index = from; index < to; index += 1) {
      if (next[index] !== old[index + by]) return false;
    }
    return true;
  };
  if (fits(likely)) return likely;
  for (let by = 0; by < Math.max(old.length, next.length); by += 1) {
    if (fits(by)) return by;
    if (fits(-by)) return -by;
  }
  return undefined;
}

function readLines(given: Given, dropped: number, last?: Reading): Reading {
  const moved = last && movedBy(last.given, given, dropped - last.dropped);
  // Another log has other ids, or a line of it would open because one of the old log was.
  const first = last ? last.first + (moved ?? last.given.length) : 0;
  const entries = given.map((line, index) => {
    if (typeof line !== "string") return line;
    const before = moved === undefined ? -1 : index + moved;
    const known = last?.given[before] === line ? last.entries[before] : undefined;
    return known ?? { ...parseLogLine(line), id: `line-${first + index}` };
  });
  return { given, dropped, first, entries };
}

/** Texts become entries once, and keep their ids when older ones are dropped or come in front. */
export function useEntries(given: Given, dropped: number): readonly LogEntry[] {
  const [reading, setReading] = useState<Reading>();
  if (!given.some((line) => typeof line === "string")) return given as readonly LogEntry[];
  if (reading?.given === given) return reading.entries;
  const next = readLines(given, dropped, reading);
  setReading(next);
  return next.entries;
}

/** Counts the shown lines that have come since the reader stopped at the end. */
export function useWaiting(
  entries: readonly LogEntry[],
  isShown: (entry: LogEntry) => boolean,
  resting: boolean,
): number {
  /** The last line there was then, whether it is shown or not. */
  const [mark, setMark] = useState<string | null>(null);
  const last = entries.at(-1)?.id;
  if (!resting && mark !== null) setMark(null);
  if (resting && mark === null && last !== undefined) setMark(last);
  if (!resting || mark === null) return 0;
  let waiting = 0;
  for (let row = entries.length - 1; row >= 0; row -= 1) {
    const entry = entries[row] as LogEntry;
    if (entry.id === mark) break;
    if (isShown(entry)) waiting += 1;
  }
  return waiting;
}

/** This near the end, in px, counts as there. */
const NEAR = 8;

/**
 * Tells the reader's way up from the box's own: scrolling up lets the end go, coming back to it follows
 * again. `goes` is called before the viewer itself goes somewhere, which is neither.
 */
export function useFollowing(setFollow: (follow: boolean) => void, toEnd: () => void) {
  const seen = useRef({
    top: 0,
    height: 0,
    acted: Number.NEGATIVE_INFINITY,
    held: false,
    own: false,
  });
  const acted = () => {
    seen.current.acted = performance.now();
    seen.current.own = false;
  };
  return {
    goes: () => {
      seen.current.own = true;
    },
    handlers: {
      onScroll: (event: UIEvent<HTMLElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
        const { top, height, acted: at, held, own } = seen.current;
        seen.current.top = scrollTop;
        seen.current.height = scrollHeight;
        if (scrollHeight - clientHeight - scrollTop <= NEAR) {
          if (scrollTop > top && !own) setFollow(true);
        } else if (
          // Held by the scrollbar in a fast log it goes down, only slower than the end does.
          held ||
          (scrollTop < top && (scrollHeight === height || performance.now() - at < 500))
        ) {
          setFollow(false);
        }
      },
      onWheel: (event: WheelEvent<HTMLElement>) => {
        acted();
        // At once: a line that comes before the scrolling does would pull the reader back.
        if (event.deltaY < 0 && !event.ctrlKey && event.currentTarget.scrollTop > 0) {
          setFollow(false);
        }
      },
      onPointerDown: () => {
        acted();
        seen.current.held = true;
        const release = () => {
          seen.current.held = false;
        };
        window.addEventListener("pointerup", release, { once: true });
        window.addEventListener("pointercancel", release, { once: true });
      },
      onTouchMove: acted,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        acted();
        if (event.target !== event.currentTarget) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === "End") {
          event.preventDefault();
          toEnd();
        } else if (["ArrowUp", "PageUp", "Home"].includes(event.key)) {
          if (event.currentTarget.scrollTop > 0) setFollow(false);
        }
      },
    },
  };
}

/** Which lines and which details are open. They stay so while the line is scrolled away. */
export function useUnfolded(onOpen: (entry: LogEntry) => void) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const onToggle = useStableCallback((entry: LogEntry, part: "text" | "details", on: boolean) => {
    if (on) onOpen(entry);
    setOpen((was) => {
      const next = new Set(was);
      if (on) next.add(`${part} ${entry.id}`);
      else next.delete(`${part} ${entry.id}`);
      return next;
    });
  });
  return { open, onToggle };
}

/** Writes the time of a line to the millisecond, or nothing. */
export function useLogClock(
  isShown: boolean,
  locale: Intl.LocalesArgument,
  timeZone: string,
): Intl.DateTimeFormat | undefined {
  return useMemo(
    () =>
      isShown
        ? new Intl.DateTimeFormat(locale, {
            timeZone,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            fractionalSecondDigits: 3,
            hourCycle: "h23",
          })
        : undefined,
    [isShown, locale, timeZone],
  );
}

/** Errors are said at most this often, in milliseconds. */
const CALM = 5000;

/**
 * Tells of the errors among new lines, together and not more often than every five seconds. It has a
 * voice of its own, or the count of a search would take the place of an error.
 */
export function useErrorSpeech(
  entries: readonly LogEntry[],
  live: boolean,
  tell: (count: number, last: string) => string,
): ReactNode {
  const { announce, region } = useAnnounce();
  const errors = useRef({ last: entries.at(-1)?.id, count: 0, text: "", said: -CALM });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = useStableCallback(() => {
    timer.current = undefined;
    const state = errors.current;
    announce(tell(state.count, state.text));
    state.count = 0;
    state.said = Date.now();
  });
  useEffect(() => {
    const state = errors.current;
    let from = entries.length - 1;
    while (from >= 0 && entries[from]?.id !== state.last) from -= 1;
    state.last = entries.at(-1)?.id;
    if (!live) {
      // What still waits is of no use any more.
      clearTimeout(timer.current);
      timer.current = undefined;
      state.count = 0;
      return;
    }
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
  return region;
}

/** Loads older lines, and says how many have come once they are there. */
export function useOlder(
  entries: readonly LogEntry[],
  load: (() => unknown) | undefined,
  tell: (count: number) => void,
) {
  const { run, pending, error } = useAsyncAction(async () => load?.());
  /** The first line when they were asked for. */
  const asked = useRef<string>(undefined);
  const say = useStableCallback(tell);
  useEffect(() => {
    if (asked.current === undefined) return;
    const count = entries.findIndex(({ id }) => id === asked.current);
    if (count === 0) return;
    asked.current = undefined;
    if (count > 0) say(count);
  }, [entries, say]);
  return {
    pending,
    failed: error !== null,
    run: () => {
      asked.current = entries[0]?.id;
      void run();
    },
  };
}
