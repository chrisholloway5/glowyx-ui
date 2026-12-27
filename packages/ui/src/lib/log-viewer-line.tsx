import { cn } from "cn";
import { memo, type ReactNode } from "react";
import type { LogEntry, LogLevel } from "./log-viewer-data.js";
import { type AnsiSpan, ansiStyle, parseAnsi } from "./parse-ansi.js";

/*
 * One line of a Log Viewer: time, level, source and text, with colours from terminal codes and the hits
 * of a search marked.
 */

/** A line longer than this is cut, and opens on a press. */
const LONGEST = 2000;

export interface LineText {
  spans: AnsiSpan[];
  /** The text without codes, in which is searched. */
  plain: string;
}

const parsed = new WeakMap<LogEntry, LineText>();

/** What a line says once its terminal codes are read. */
export function lineText(entry: LogEntry): LineText {
  let found = parsed.get(entry);
  if (!found) {
    const spans: AnsiSpan[] = [];
    let end = entry.text.length;
    while (entry.text[end - 1] === "\n") end -= 1;
    parseAnsi(entry.text.slice(0, end)).lines.forEach((line, index) => {
      if (index) spans.push({ text: "\n" });
      spans.push(...line);
    });
    found = { spans, plain: spans.map((span) => span.text).join("") };
    parsed.set(entry, found);
  }
  return found;
}

/** Where a line is cut while it is folded: at its first break, or where it gets too long. */
export function foldOf(plain: string): number {
  const broken = plain.indexOf("\n");
  return Math.min(broken < 0 ? plain.length : broken, LONGEST);
}

function timeOf({ time }: LogEntry): Date | undefined {
  const date = new Date(time ?? Number.NaN);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** A line as it is read, with what is folded away. */
export function writtenLine(
  entry: LogEntry,
  clock: Intl.DateTimeFormat | undefined,
  words: LineWords,
): string {
  const time = timeOf(entry);
  return [
    time && clock?.format(time),
    entry.level && words.level(entry.level).toUpperCase(),
    entry.source,
    lineText(entry).plain,
  ]
    .filter(Boolean)
    .join(" ");
}

export interface LineWords {
  level: (level: LogLevel) => string;
  showAll: (letters: string) => string;
  unfold: (lines: string, count: number) => string;
  showLess: string;
  details: string;
}

export interface LogLineProps {
  entry: LogEntry;
  /** The places of the search's hits in the plain text. */
  hits: readonly { start: number; end: number }[];
  /** Which of them is the one the reader stands on, or -1. */
  current: number;
  clock: Intl.DateTimeFormat | undefined;
  number: Intl.NumberFormat;
  wrap: boolean;
  ansi: boolean;
  open: boolean;
  /** Whether its details show. */
  detailed: boolean;
  /** Unfolds the line or its details, or folds them. */
  onToggle: (entry: LogEntry, part: "text" | "details", on: boolean) => void;
  hasDetail: boolean;
  /** Draws the details. Only a line that shows them gets it, so that the others needn't be drawn again. */
  detail: ((entry: LogEntry) => ReactNode) | undefined;
  words: LineWords;
}

const levelClasses: Record<LogLevel, string> = {
  debug: "text-muted-foreground",
  info: "text-info forced-colors:text-inherit",
  // The warning colour is one to fill with: as text it is too faint on a light page.
  warn: "rounded-xs bg-warning/30 px-1",
  error: "text-destructive forced-colors:text-inherit",
};

const press =
  "min-h-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) rounded-sm px-1.5 font-sans text-primary text-xs underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** The pieces of the text up to `end`, cut where a hit begins or ends. */
function pieces({ spans }: LineText, props: LogLineProps, end: number) {
  const { hits, current, ansi } = props;
  const out: ReactNode[] = [];
  let at = 0;
  let next = 0;
  for (const { text, ...look } of spans) {
    const stop = Math.min(at + text.length, end);
    const style = ansi && Object.keys(look).length > 0 ? ansiStyle(look) : undefined;
    for (let from = at; from < stop; ) {
      while ((hits[next]?.end ?? Number.POSITIVE_INFINITY) <= from) next += 1;
      const hit = hits[next];
      const inside = hit !== undefined && hit.start <= from;
      const to = Math.min(stop, (inside ? hit.end : hit?.start) ?? stop);
      let piece: ReactNode = text.slice(from - at, to - at);
      if (inside) {
        piece = (
          <mark
            data-slot="log-viewer-mark"
            data-current={next === current ? "" : undefined}
            className="scroll-m-8 rounded-xs bg-warning/30 text-inherit underline data-current:bg-warning data-current:text-background forced-colors:bg-[Mark] forced-colors:text-[MarkText] forced-colors:data-current:outline-2 forced-colors:data-current:outline"
          >
            {piece}
          </mark>
        );
      }
      if (look.href && ansi) {
        piece = (
          <a
            data-slot="log-viewer-link"
            href={look.href}
            target="_blank"
            rel="noreferrer noopener"
            className="underline underline-offset-4"
          >
            {piece}
          </a>
        );
      }
      out.push(
        <span
          data-slot="log-viewer-piece"
          key={from}
          className={style?.className}
          style={style?.style}
        >
          {piece}
        </span>,
      );
      from = to;
    }
    at = stop;
  }
  return out;
}

/** Drawn again only when something of its own changes: a live log has a new line in every frame. */
export const LogLine = memo(function LogLine(props: LogLineProps) {
  const { entry, clock, number, wrap, open, detailed, onToggle, hasDetail, detail, words } = props;
  const text = lineText(entry);
  const { plain } = text;
  const fold = foldOf(plain);
  const end = open ? plain.length : fold;
  const more = plain.split("\n").length - 1;
  const time = timeOf(entry);

  return (
    <div data-slot="log-viewer-line" data-level={entry.level} className="min-w-0">
      <div
        data-slot="log-viewer-parts"
        className={cn(
          "flex items-baseline gap-x-2 px-3 py-0.5",
          wrap ? "flex-wrap" : "w-max min-w-full",
          entry.level === "error" && "bg-destructive/10",
        )}
      >
        {clock && time && (
          <time
            data-slot="log-viewer-time"
            dateTime={time.toISOString()}
            title={time.toISOString()}
            suppressHydrationWarning
            className="shrink-0 text-muted-foreground tabular-nums"
          >
            {clock.format(time)}
          </time>
        )}
        {entry.level && (
          <span
            data-slot="log-viewer-level"
            className={cn("shrink-0 font-semibold uppercase", levelClasses[entry.level])}
          >
            {words.level(entry.level)}
          </span>
        )}
        {entry.source && (
          <bdi data-slot="log-viewer-source" className="shrink-0 text-muted-foreground">
            {entry.source}
          </bdi>
        )}
        <span
          dir="ltr"
          data-slot="log-viewer-text"
          className={cn(
            "text-start",
            wrap ? "wrap-anywhere min-w-0 flex-[1_1_12rem] whitespace-pre-wrap" : "whitespace-pre",
          )}
        >
          {pieces(text, props, end)}
          {plain.length > end && "…"}
        </span>
        {(plain.length > fold || hasDetail) && (
          <span
            data-slot="log-viewer-presses"
            // At the end of a long line nobody would find them. On a phone they would hide the text.
            className={cn("flex shrink-0 gap-1", !wrap && "end-1 rounded-sm bg-card sm:sticky")}
          >
            {plain.length > fold && (
              <button
                data-slot="log-viewer-unfold"
                type="button"
                aria-expanded={open}
                className={press}
                suppressHydrationWarning
                onClick={() => onToggle(entry, "text", !open)}
              >
                {open
                  ? words.showLess
                  : more > 0
                    ? words.unfold(number.format(more), more)
                    : words.showAll(number.format(plain.length))}
              </button>
            )}
            {hasDetail && (
              <button
                data-slot="log-viewer-details"
                type="button"
                aria-expanded={detailed}
                className={press}
                onClick={() => onToggle(entry, "details", !detailed)}
              >
                {words.details}
              </button>
            )}
          </span>
        )}
      </div>
      {detail && (
        <div
          // The log reads from left to right on every page. This is the app's, in its own language.
          dir="auto"
          data-slot="log-viewer-detail"
          className="border-border border-y px-3 py-2 font-sans"
        >
          {detail(entry)}
        </div>
      )}
    </div>
  );
});
