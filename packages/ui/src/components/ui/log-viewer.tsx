"use client";

import { cn } from "cn";
import {
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { LogViewerContext, type LogViewerState, logLevels } from "../../lib/log-viewer-context.js";
import { copyMarked, selectAll, useMarked } from "../../lib/log-viewer-copy.js";
import type { LogEntry, LogLevel } from "../../lib/log-viewer-data.js";
import {
  type LogViewerLabels,
  logWords,
  useEntries,
  useErrorSpeech,
  useFollowing,
  useLogClock,
  useOlder,
  useUnfolded,
  useWaiting,
} from "../../lib/log-viewer-hooks.js";
import { foldOf, LogLine, lineText, writtenLine } from "../../lib/log-viewer-line.js";
import { aroundHit, type LogHit, nextHit, reveal, useHits } from "../../lib/log-viewer-search.js";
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
  /** Whether long lines wrap, when you control it. */
  wrap?: boolean | undefined;
  /** Whether they wrap at first. Default `false`. */
  defaultWrap?: boolean | undefined;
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
    defaultWrap = false,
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
  const labels = useMemo(() => ({ ...logWords, ...own }), [own]);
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
  const [wrap, setWrap] = useControllableState<boolean>({
    value: wrapProp,
    defaultValue: defaultWrap,
    onValueChange: onWrapChange,
    name: "wrap",
  });

  const entries = useEntries(given, dropped);
  const all = levels.length === logLevels.length;
  const isShown = ({ level }: LogEntry) => all || !level || levels.includes(level);
  // biome-ignore lint/correctness/useExhaustiveDependencies: isShown reads nothing but the levels
  const shown = useMemo(() => (all ? entries : entries.filter(isShown)), [entries, levels]);
  const count = shown.length;
  const hidden = entries.length - count;
  const { hits, current, rangesOf, standOn } = useHits(shown, query);
  const stood = hits[current];
  const total = hits.length;

  // ---- The box. It holds still while the reader is somewhere else, and while text is marked.
  const box = useRef<HTMLElement>(null);
  const items = useRef<ReturnType<typeof useVirtualRows>["items"]>([]);
  const marked = useMarked(box, items);
  const holds = marked?.isEmpty === false;
  const follows = follow && !holds;
  const [focused, setFocused] = useState<string>();
  const rows = useVirtualRows({
    count,
    getKey: (row) => shown[row]?.id ?? row,
    estimate: 24,
    scroller: box,
    overscan: count <= FEW ? Number.POSITIVE_INFINITY : 10,
    initialCount: count <= FEW ? Number.POSITIVE_INFINITY : 40,
    // The line with the focus, and those at the ends of what is marked: gone from the page, both would be lost.
    keep: [focused, marked?.from, marked?.to]
      .map((id) => (id === undefined ? -1 : shown.findIndex((entry) => entry.id === id)))
      .filter((row) => row >= 0),
    anchor: follows ? "end" : "start",
  });
  useIsomorphicLayoutEffect(() => {
    items.current = rows.items;
  });

  const lastId = shown[count - 1]?.id;
  const goToEnd = useStableCallback(() => {
    if (count > 0) rows.scrollToIndex(count - 1, { align: "end" });
  });
  useIsomorphicLayoutEffect(() => {
    if (follows && lastId !== undefined) goToEnd();
  }, [follows, lastId, goToEnd]);
  /** Follows from now on, also when text is marked, which would hold the box still. */
  const followEnd = () => {
    if (holds) box.current?.ownerDocument.getSelection()?.removeAllRanges();
    setFollow(true);
    goToEnd();
  };
  const { goes, handlers } = useFollowing(setFollow, followEnd);
  const waiting = useWaiting(entries, isShown, !follows);

  // A line that the buffer drops, or the button for older ones, may go with the focus on it.
  const root = useRef<HTMLElement>(null);
  useFocusHandover(root, rows.items, () => box.current);
  const rootRef = useMergedRefs(ref as ForwardedRef<HTMLElement>, root);

  // ---- Saying: hits once, and errors calmly.
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const { announce, region } = useAnnounce({ delay: 500 });
  const told = useRef(query);
  useEffect(() => {
    if (told.current === query) return;
    told.current = query;
    if (query) announce(total ? `${labels.search}: ${number.format(total)}` : labels.noHits);
  });
  const errors = useErrorSpeech(entries, live, labels.errors);
  const older = useOlder(entries, onLoadOlder, (added) =>
    announce(labels.olderLoaded(number.format(added), added)),
  );

  const show = useStableCallback((entry: LogEntry) => {
    rows.scrollToIndex(shown.indexOf(entry), { align: "nearest" });
  });
  const { open, onToggle } = useUnfolded((entry) => {
    // What somebody opens to read mustn't be pushed away by the next line, nor open below the box.
    goes();
    setFollow(false);
    requestAnimationFrame(() => show(entry));
  });

  // ---- Going from hit to hit.
  const step = (by: 1 | -1) => {
    if (!total || !box.current) return;
    const next = nextHit(hits, current, by, box.current, rows.items);
    const hit = hits[next] as LogHit;
    const entry = shown[hit.row] as LogEntry;
    const range = rangesOf(entry)[hit.n];
    const { plain } = lineText(entry);
    goes();
    standOn(hit);
    setFollow(false);
    if (range && range.end > foldOf(plain)) onToggle(entry, "text", true);
    rows.scrollToIndex(hit.row, { align: "center" });
    reveal(box);
    const place = labels.hits(number.format(next + 1), number.format(total));
    announce(range ? `${place}: ${aroundHit(plain, range)}` : place);
  };

  const clock = useLogClock(showTime, locale, timeZone);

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
    setWrap: (next) => setWrap(next),
    follow,
    setFollow: (next) => (next ? followEnd() : setFollow(false)),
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
              <Button variant="outline" size="sm" loading={older.pending} onClick={older.run}>
                {labels.older}
              </Button>
              {older.failed && (
                <p
                  data-slot="log-viewer-older-failed"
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
            // A log reads from left to right on every page, and its lines begin below each other.
            dir="ltr"
            style={{ height }}
            className={cn(
              "isolate min-w-0 overflow-auto overscroll-contain rounded-md border border-border bg-card py-1 font-mono text-card-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring [scrollbar-color:var(--input)_transparent]",
              size === "sm" ? "text-xs leading-5" : "text-[0.8125rem] leading-5",
            )}
            {...handlers}
            onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
              handlers.onKeyDown(event);
              selectAll(event);
            }}
            onCopy={(event) =>
              copyMarked(event, {
                items: rows.items,
                count,
                lineAt: (row) => writtenLine(shown[row] as LogEntry, clock, labels),
                textAt: (row) => lineText(shown[row] as LogEntry).plain,
              })
            }
            onFocus={(event: FocusEvent<HTMLElement>) => {
              if (event.target === event.currentTarget) setFocused(undefined);
            }}
            onBlur={(event) => {
              const { currentTarget, relatedTarget, target } = event;
              // Another window came in front, and the focus will be back here.
              if (target === target.ownerDocument.activeElement) return;
              if (!currentTarget.contains(relatedTarget)) setFocused(undefined);
            }}
          >
            {count === 0 ? (
              <p
                dir="auto"
                data-slot="log-viewer-empty"
                className={cn(note, "p-4 text-center font-sans")}
              >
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
                        current={stood?.id === entry.id ? stood.n : -1}
                        clock={clock}
                        number={number}
                        wrap={wrap}
                        ansi={ansi}
                        open={open.has(`text ${entry.id}`)}
                        detailed={open.has(`details ${entry.id}`)}
                        onToggle={onToggle}
                        hasDetail={renderDetail !== undefined}
                        detail={open.has(`details ${entry.id}`) ? renderDetail : undefined}
                        words={labels}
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
            {!follows && (live || waiting > 0) && (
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
                  followEnd();
                  // The button goes, and the focus goes to what it showed.
                  box.current?.focus({ preventScroll: true });
                }}
              >
                {labels.newLines(number.format(waiting), waiting)}
              </Button>
            )}
          </div>
          {region}
          {errors}
        </LogViewerContext.Provider>
      ),
    },
    rootRef,
    { "data-size": size, "data-surface": surface, "data-follow": follow ? "" : undefined },
  );
});
