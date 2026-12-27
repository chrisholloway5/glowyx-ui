import { cn } from "cn";
import type { ReactNode } from "react";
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
    parseAnsi(entry.text.replace(/\n+$/, "")).lines.forEach((line, index) => {
      if (index) spans.push({ text: "\n" });
      spans.push(...line);
    });
    found = { spans, plain: spans.map((span) => span.text).join("") };
    parsed.set(entry, found);
  }
  return found;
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
  onOpen: (open: boolean) => void;
  /** Whether its details show, and the change of that. */
  detailed: boolean;
  onDetail: (detailed: boolean) => void;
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
            className="rounded-xs bg-warning/30 text-inherit underline data-current:bg-warning data-current:text-background forced-colors:bg-[Mark] forced-colors:text-[MarkText] forced-colors:data-current:outline-2 forced-colors:data-current:outline"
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

export function LogLine(props: LogLineProps) {
  const { entry, hits, current, clock, number, wrap, open, onOpen, detail, words } = props;
  const { detailed, onDetail } = props;
  const text = lineText(entry);
  const { plain } = text;
  const broken = plain.indexOf("\n");
  const first = broken < 0 ? plain.length : broken;
  const cut = Math.min(first, LONGEST);
  // The hit that is stood on is never out of sight.
  const shown = open || (hits[current]?.end ?? 0) > cut;
  const end = shown ? plain.length : cut;
  const more = plain.split("\n").length - 1;
  const date = new Date(entry.time ?? Number.NaN);
  const isTime = !Number.isNaN(date.getTime());

  return (
    <div data-slot="log-viewer-line" data-level={entry.level} className="min-w-0">
      <div
        data-slot="log-viewer-row"
        className={cn(
          "flex items-baseline gap-x-2 px-3 py-0.5",
          wrap ? "flex-wrap" : "w-max min-w-full",
          entry.level === "error" && "bg-destructive/10",
        )}
      >
        {clock && isTime && (
          <time
            data-slot="log-viewer-time"
            dateTime={date.toISOString()}
            suppressHydrationWarning
            className="shrink-0 text-muted-foreground tabular-nums"
          >
            {clock.format(date)}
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
          {!shown && plain.length > end && "…"}
        </span>
        {(more > 0 || first > LONGEST) && (
          <button
            data-slot="log-viewer-unfold"
            type="button"
            aria-expanded={shown}
            className={press}
            suppressHydrationWarning
            onClick={() => onOpen(!shown)}
          >
            {shown
              ? words.showLess
              : more > 0
                ? words.unfold(number.format(more), more)
                : words.showAll(number.format(plain.length))}
          </button>
        )}
        {detail && (
          <button
            data-slot="log-viewer-details"
            type="button"
            aria-expanded={detailed}
            className={press}
            onClick={() => onDetail(!detailed)}
          >
            {words.details}
          </button>
        )}
      </div>
      {detail && detailed && (
        <div data-slot="log-viewer-detail" className="border-border border-y px-3 py-2 font-sans">
          {detail(entry)}
        </div>
      )}
    </div>
  );
}
