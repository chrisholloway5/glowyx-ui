"use client";

import { cn } from "cn";
import {
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { findText, type TextRange } from "../../lib/find-text.js";
import { LogViewerContext, type LogViewerState, logLevels } from "../../lib/log-viewer-context.js";
import type { LogEntry, LogLevel } from "../../lib/log-viewer-data.js";
import {
  type LogViewerLabels,
  logWords,
  useEntries,
  useErrorSpeech,
  useFollowing,
  useSelecting,
} from "../../lib/log-viewer-hooks.js";
import { type LineWords, LogLine, lineText } from "../../lib/log-viewer-line.js";
import { Button } from "./button.js";

/** Up to here every line stays in the page, so that the browser's own search finds it. */
const FEW = 500;

export interface LogViewerOwnProps {
  /** The lines: entries, or texts that `parseLogLine` reads. */
  lines: readonly (LogEntry | string)[];
  /** Names the log. */
  label: string;
  /** Whether the end is kept in view, when you control it. */
  follow?: boolean | undefined;
  /** Whether it starts at the end and follows. Default `true`. */
  defaultFollow?: boolean | undefined;
  /** Runs when the reader scrolls away, comes back, or presses Pause or Follow. */
  onFollowChange?: ((follow: boolean) => void) | undefined;
  /** The levels shown, when you control them. A line without a level is always shown. */
  levels?: readonly LogLevel[] | undefined;
  /** Runs when the levels are changed. */
  onLevelsChange?: ((levels: LogLevel[]) => void) | undefined;
  /** What is searched for, when you control it. */
  search?: string | undefined;
  /** Runs when the search is changed. */
  onSearchChange?: ((search: string) => void) | undefined;
  /** Shows the time of each line. Default `true`. */
  showTime?: boolean | undefined;
  /** Wraps long lines, at first or when you change it. Default `false`. */
  wrap?: boolean | undefined;
  /** Runs when wrapping is turned on or off. */
  onWrapChange?: ((wrap: boolean) => void) | undefined;
  /** Draws the colours and links of terminal codes. Default `true`. */
  ansi?: boolean | undefined;
  /** The height of the box, in px or as a CSS length. Default `"24rem"`. */
  height?: number | string | undefined;
  /** The size of the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** `"dark"` is dark in a light page too. Default `"theme"`. */
  surface?: "theme" | "dark" | undefined;
  /** New errors are said to screen readers. Default `false`. */
  live?: boolean | undefined;
  /** How many older lines your buffer has dropped, which is said at the top. */
  dropped?: number | undefined;
  /** Adds a button that loads older lines. */
  onLoadOlder?: (() => unknown) | undefined;
  /** Adds a Details button to each line, which shows what this draws. */
  renderDetail?: ((entry: LogEntry) => ReactNode) | undefined;
  /** The language of times and counts. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone of the times. Default: the reader's. */
  timeZone?: string | undefined;
  /** Its words, for another language. */
  labels?: Partial<LogViewerLabels> | undefined;
  /** A `<LogToolbar />`, or your own, above the log. */
  children?: ReactNode | undefined;
}

export type { LogViewerLabels };

export type LogViewerProps = LogViewerOwnProps & Omit<PartProps<"div">, keyof LogViewerOwnProps>;

interface Hit {
  id: string;
  /** The line's place among those shown, and the hit's place in the line. */
  row: number;
  n: number;
}

/**
 * Reads long and live logs: follows the end until the reader scrolls up, filters by level and searches.
 * It fetches nothing.
 */
export const LogViewer = forwardRef<HTMLElement, LogViewerProps>(function LogViewer(
  {
    lines: given,
    label,
    follow: followProp,
    defaultFollow = true,
    onFollowChange,
    levels: levelsProp,
    onLevelsChange,
    search: searchProp,
    onSearchChange,
    showTime = true,
    wrap: wrapProp,
    onWrapChange,
    ansi = true,
    height = "24rem",
    size = "md",
    surface = "theme",
    live = false,
    dropped = 0,
    onLoadOlder,
    renderDetail,
    locale: ownLocale,
    timeZone: ownZone,
    labels: own,
    children,
    ...props
  },
  ref,
) {
  const labels = { ...logWords, ...own };
  const { locale, timeZone } = useDateSettings({ locale: ownLocale, timeZone: ownZone });
  const [follow, setFollow] = useControllableState<boolean>({
    value: followProp,
    defaultValue: defaultFollow,
    onValueChange: onFollowChange,
    name: "follow",
  });
  const [levels, setLevels] = useControllableState<readonly LogLevel[]>({
    value: levelsProp,
    defaultValue: logLevels,
    onValueChange: onLevelsChange as ((levels: readonly LogLevel[]) => void) | undefined,
    name: "levels",
  });
  const [query, setQuery] = useControllableState<string>({
    value: searchProp,
    defaultValue: "",
    onValueChange: onSearchChange,
    name: "search",
  });
  const [wrap, setWrap] = useState(wrapProp ?? false);
  const [lastWrap, setLastWrap] = useState(wrapProp);
  if (wrapProp !== lastWrap) {
    setLastWrap(wrapProp);
    setWrap(wrapProp ?? false);
  }

  const entries = useEntries(given, dropped);
  const shown = useMemo(
    () =>
      levels.length === logLevels.length
        ? entries
        : entries.filter((entry) => !entry.level || levels.includes(entry.level)),
    [entries, levels],
  );
  const count = shown.length;
  const hidden = entries.length - count;

  // ---- Search: each line is gone through once for a query.
  const found = useMemo(() => ({ query, lines: new WeakMap<LogEntry, TextRange[]>() }), [query]);
  const rangesOf = (entry: LogEntry) => {
    let ranges = found.lines.get(entry);
    if (!ranges) {
      ranges = found.query
        ? findText(lineText(entry).plain, found.query, { terms: "phrase", limit: 100 })
        : [];
      found.lines.set(entry, ranges);
    }
    return ranges;
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: rangesOf reads found
  const hits = useMemo(() => {
    const all: Hit[] = [];
    if (found.query) {
      shown.forEach((entry, row) => {
        for (const n of rangesOf(entry).keys()) all.push({ id: entry.id, row, n });
      });
    }
    return all;
    // eslint-disable-next-line -- rangesOf reads nothing but `found`, which is listed
  }, [shown, found]);
  const [stood, setStood] = useState<{ id: string; n: number; query: string } | null>(null);
  const current =
    stood?.query === query ? hits.findIndex((hit) => hit.id === stood.id && hit.n === stood.n) : -1;

  // ---- The box.
  const box = useRef<HTMLElement>(null);
  const selecting = useSelecting(box);
  const [focused, setFocused] = useState<string | null>(null);
  const keep = focused === null ? [] : [shown.findIndex((entry) => entry.id === focused)];
  const rows = useVirtualRows({
    count,
    getKey: (row) => shown[row]?.id ?? row,
    estimate: 24,
    scroller: box,
    overscan: count <= FEW ? Number.POSITIVE_INFINITY : 10,
    initialCount: count <= FEW ? Number.POSITIVE_INFINITY : 40,
    keep: keep.filter((row) => row >= 0),
    anchor: follow && !selecting ? "end" : "start",
  });

  const lastId = shown[count - 1]?.id;
  const toEnd = useStableCallback(() => {
    if (count > 0) rows.scrollToIndex(count - 1, { align: "end" });
  });
  useIsomorphicLayoutEffect(() => {
    if (follow && !selecting && lastId !== undefined) toEnd();
  }, [follow, selecting, lastId, toEnd]);

  const handlers = useFollowing(setFollow, toEnd);

  // A line that the buffer drops, or the button for older ones, may go with the focus on it.
  const root = useRef<HTMLElement>(null);
  useFocusHandover(root, rows.items, () => box.current);
  const rootRef = useMergedRefs(ref as ForwardedRef<HTMLElement>, root);

  // ---- What has come since the reader left.
  const [mark, setMark] = useState<string | null>(null);
  if (follow && mark !== null) setMark(null);
  if (!follow && mark === null && lastId !== undefined) setMark(lastId);
  let waiting = 0;
  if (!follow && mark !== null) {
    let row = count - 1;
    while (row >= 0 && shown[row]?.id !== mark) row -= 1;
    waiting = row < 0 ? count : count - 1 - row;
  }

  // ---- Saying: hits once, and errors calmly.
  const number = new Intl.NumberFormat(locale);
  const { announce, region } = useAnnounce({ delay: 500 });
  const total = hits.length;
  const told = useRef(query);
  useEffect(() => {
    if (told.current === query) return;
    told.current = query;
    if (query) announce(total ? `${labels.search}: ${number.format(total)}` : labels.noHits);
  });

  useErrorSpeech(entries, live, (count, last) => announce(labels.errors(count, last)));

  // ---- Going from hit to hit.
  const step = (by: 1 | -1) => {
    if (!total) return;
    // From the end of the log at first, where the newest lines are.
    const next = current < 0 ? (by > 0 ? 0 : total - 1) : (current + by + total) % total;
    const hit = hits[next] as Hit;
    setStood({ id: hit.id, n: hit.n, query });
    setFollow(false);
    rows.scrollToIndex(hit.row, { align: "center" });
    announce(labels.hits(number.format(next + 1), number.format(total)));
  };

  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string, on: boolean) =>
    setOpen((was) => {
      const set = new Set(was);
      if (on) set.add(key);
      else set.delete(key);
      return set;
    });
  const older = useAsyncAction(async () => onLoadOlder?.());

  const clock = useMemo(
    () =>
      showTime
        ? new Intl.DateTimeFormat(locale, {
            timeZone,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            fractionalSecondDigits: 3,
            hourCycle: "h23",
          })
        : undefined,
    [showTime, locale, timeZone],
  );
  const lineWords: LineWords = labels;

  const state: LogViewerState = {
    lines: entries,
    query,
    setQuery: (next) => setQuery(next),
    total,
    current,
    step,
    levels,
    setLevels: (next) => setLevels(next),
    wrap,
    setWrap: (next) => {
      setWrap(next);
      onWrapChange?.(next);
    },
    follow,
    setFollow,
    levelName: labels.level,
    number,
    labels,
  };

  const note = "m-0 text-muted-foreground text-xs";

  return usePart(
    "div",
    "log-viewer",
    cn(
      "flex min-w-0 max-w-full flex-col gap-2 text-foreground",
      surface === "dark" && "dark rounded-lg bg-background p-2",
    ),
    {
      ...props,
      children: (
        <LogViewerContext.Provider value={state}>
          {children}
          {dropped > 0 && (
            <p data-slot="log-viewer-dropped" className={note} suppressHydrationWarning>
              {labels.dropped(number.format(dropped), dropped)}
            </p>
          )}
          {onLoadOlder && (
            <div data-slot="log-viewer-older-row" className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                loading={older.pending}
                onClick={() => void older.run()}
              >
                {labels.older}
              </Button>
              {older.error !== null && (
                <p
                  data-slot="log-viewer-dropped"
                  role="alert"
                  className="m-0 font-medium text-destructive text-xs"
                >
                  {labels.olderFailed}
                </p>
              )}
            </div>
          )}
          <section
            ref={box}
            aria-label={label}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, and the keys do it
            tabIndex={0}
            data-slot="log-viewer-box"
            data-wrap={wrap ? "" : undefined}
            style={{ height }}
            className={cn(
              "isolate min-w-0 overflow-auto overscroll-contain rounded-md border border-border bg-card py-1 font-mono text-card-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring [scrollbar-color:var(--input)_transparent]",
              size === "sm" ? "text-xs leading-5" : "text-[0.8125rem] leading-5",
            )}
            {...handlers}
            onFocus={(event: FocusEvent<HTMLElement>) => {
              if (event.target === event.currentTarget) setFocused(null);
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
            }}
          >
            {count === 0 ? (
              <p data-slot="log-viewer-empty" className={cn(note, "p-4 text-center font-sans")}>
                {entries.length === 0 ? labels.empty : labels.allHidden}
              </p>
            ) : (
              <div style={{ paddingTop: rows.before, paddingBottom: rows.after }}>
                {rows.items.map((row) => {
                  const entry = shown[row.index] as LogEntry;
                  return (
                    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears which line has the focus
                    <div
                      data-slot="log-viewer-row"
                      key={row.key}
                      ref={row.measure}
                      onFocus={() => setFocused(entry.id)}
                      style={row.gap ? { marginTop: row.gap } : undefined}
                      className="flow-root"
                    >
                      <LogLine
                        entry={entry}
                        hits={rangesOf(entry)}
                        current={
                          current >= 0 && hits[current]?.id === entry.id ? (stood?.n ?? -1) : -1
                        }
                        clock={clock}
                        number={number}
                        wrap={wrap}
                        ansi={ansi}
                        open={open.has(entry.id)}
                        onOpen={(next) => toggle(entry.id, next)}
                        detailed={open.has(`details of ${entry.id}`)}
                        onDetail={(next) => toggle(`details of ${entry.id}`, next)}
                        detail={renderDetail}
                        words={lineWords}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          <div data-slot="log-viewer-status" className="flex min-w-0 flex-wrap items-center gap-2">
            {hidden > 0 && (
              <p data-slot="log-viewer-hidden" className={note} suppressHydrationWarning>
                {labels.hidden(number.format(hidden), hidden)}
              </p>
            )}
            {!follow && (live || waiting > 0) && (
              <p data-slot="log-viewer-paused" className={note}>
                {labels.paused(number.format(waiting), waiting)}
              </p>
            )}
            {waiting > 0 && (
              <Button
                variant="secondary"
                size="sm"
                className="ms-auto"
                onClick={() => {
                  setFollow(true);
                  toEnd();
                  // The button goes, and the focus goes to what it showed.
                  box.current?.focus({ preventScroll: true });
                }}
              >
                {labels.newLines(number.format(waiting), waiting)}
              </Button>
            )}
          </div>
          {region}
        </LogViewerContext.Provider>
      ),
    },
    rootRef,
    { "data-size": size, "data-surface": surface, "data-follow": follow ? "" : undefined },
  );
});
