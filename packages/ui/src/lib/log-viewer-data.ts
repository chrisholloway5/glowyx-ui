import { useEffect, useState } from "react";

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  /** Tells the line from the others, also after older ones are gone. */
  id: string;
  /** The line. It may have terminal colour codes, and several lines, such as an error with its trace. */
  text: string;
  time?: string | number | Date | undefined;
  level?: LogLevel | undefined;
  /** Where it came from, such as a service. */
  source?: string | undefined;
}

const levels: Record<string, LogLevel> = {
  trace: "debug",
  debug: "debug",
  verbose: "debug",
  info: "info",
  notice: "info",
  warn: "warn",
  warning: "warn",
  err: "error",
  error: "error",
  fatal: "error",
  crit: "error",
  critical: "error",
  panic: "error",
};

/** A time that can be read, or nothing. */
function safeDate(value: string | number): string | undefined {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

const levelOf = (value: unknown): LogLevel | undefined => {
  // Numbers as pino writes them: 10 to 60.
  if (typeof value === "number") {
    if (value >= 50) return "error";
    if (value >= 40) return "warn";
    return value >= 30 ? "info" : "debug";
  }
  const word = typeof value === "string" ? value.toLowerCase() : "";
  return Object.hasOwn(levels, word) ? levels[word] : undefined;
};

let count = 0;
function nextId(): string {
  count += 1;
  return `log-${count}`;
}

/** Colour codes that may stand in front of a level or a time. */
const ESC = String.fromCharCode(27);
const codes = `(?:${ESC}\\[[\\d;]*m)*`;
const names = Object.keys(levels).join("|");
const stamp =
  "\\d{4}-\\d\\d-\\d\\d[T ]\\d\\d:\\d\\d(?::\\d\\d(?:[.,]\\d+)?)?(?:Z|[+-]\\d\\d:?\\d\\d)?";

const times = new RegExp(`^${codes}(?:\\[(${stamp})\\]|(${stamp}))[\\s|]*`);
const level = new RegExp(
  `^${codes}(?:\\[(${names})\\]|(${names})(?=${codes}(?:\\s*[:|]|\\s|$)))${codes}\\s*[:|-]?\\s*`,
  "i",
);
const source = new RegExp(`^${codes}\\[([\\w./-]+)\\]:?\\s+`);
const syslog = /^[A-Z][a-z]{2} [ \d]\d \d\d:\d\d:\d\d \S+ ([\w./-]+)(?:\[\d+\])?: /;

/** `key=value` and `key="a value"`, as logfmt writes. */
const pairs = /([\w.-]+)=("(?:\\.|[^"\\])*"|[^\s"]*)/g;

const text = (value: unknown) => (typeof value === "string" ? value : undefined);

/** A line that is an object: JSON, or logfmt with a message. */
function fields(line: string): LogEntry | undefined {
  let found: Record<string, unknown> | undefined;
  if (line.startsWith("{")) {
    try {
      found = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return undefined;
    }
  } else if (/(?:^|\s)(?:msg|message)=/.test(line)) {
    found = {};
    for (const [, key, value = ""] of line.matchAll(pairs)) {
      found[key as string] = value.startsWith('"')
        ? value.slice(1, -1).replace(/\\(.)/g, "$1")
        : value;
    }
  }
  const message = text(found?.["msg"]) ?? text(found?.["message"]);
  if (!found || message === undefined) return undefined;
  const time = found["time"] ?? found["timestamp"] ?? found["ts"];
  return {
    id: nextId(),
    text: message,
    time: typeof time === "number" || typeof time === "string" ? safeDate(time) : undefined,
    level: levelOf(found["level"] ?? found["severity"] ?? found["lvl"]),
    source: text(found["source"]) ?? text(found["service"]) ?? text(found["name"]),
  };
}

/**
 * Reads one line: its time, level and source where they stand at its start, and JSON or logfmt. What it
 * doesn't know stays in the text.
 */
export function parseLogLine(line: string): LogEntry {
  const object = fields(line);
  if (object) return object;
  const entry: LogEntry = { id: nextId(), text: line };
  const fromSyslog = syslog.exec(line);
  if (fromSyslog) {
    entry.source = fromSyslog[1];
    return entry;
  }
  let rest = line;
  const when = times.exec(rest);
  if (when) {
    entry.time = safeDate((when[1] ?? when[2] ?? "").replace(" ", "T").replace(",", "."));
    rest = rest.slice(when[0].length);
  }
  const how = level.exec(rest);
  if (how) {
    entry.level = levelOf(how[1] ?? how[2]);
    rest = rest.slice(how[0].length);
  }
  const from = (when || how) && source.exec(rest);
  if (from) {
    entry.source = from[1];
    rest = rest.slice(from[0].length);
  }
  entry.text = rest;
  return entry;
}

export interface UseLogBufferOptions {
  /** How many lines are kept. Older ones are dropped. Default `10000`. */
  limit?: number | undefined;
}

export interface UseLogBufferReturn {
  lines: readonly LogEntry[];
  /** Adds entries, or lines as text. They show once a frame, however often it is called. */
  push: (entries: LogEntry | string | readonly (LogEntry | string)[]) => void;
  clear: () => void;
  /** How many lines were dropped for the limit since the start or the last `clear`. */
  dropped: number;
}

interface Kept {
  lines: readonly LogEntry[];
  dropped: number;
}

const nothing: Kept = { lines: [], dropped: 0 };

function createBuffer(publish: (change: (kept: Kept) => Kept) => void) {
  let waiting: LogEntry[] = [];
  let lost = 0;
  let limit = 10_000;
  let cancel: (() => void) | undefined;

  const flush = () => {
    cancel = undefined;
    const added = waiting;
    const already = lost;
    waiting = [];
    lost = 0;
    publish((kept) => {
      const all = kept.lines.concat(added);
      const over = Math.max(0, all.length - limit);
      return { lines: over ? all.slice(over) : all, dropped: kept.dropped + already + over };
    });
  };
  // A hidden tab has no frames.
  const soon = () => {
    if (typeof requestAnimationFrame === "function" && !document.hidden) {
      const frame = requestAnimationFrame(flush);
      return () => cancelAnimationFrame(frame);
    }
    const timer = setTimeout(flush, 100);
    return () => clearTimeout(timer);
  };
  const stop = () => {
    cancel?.();
    cancel = undefined;
  };

  return {
    use(next: number) {
      limit = next;
    },
    push(entries: LogEntry | string | readonly (LogEntry | string)[]) {
      for (const entry of Array.isArray(entries) ? entries : [entries as LogEntry | string]) {
        waiting.push(typeof entry === "string" ? parseLogLine(entry) : entry);
      }
      // What no frame has taken yet doesn't grow without end.
      if (waiting.length > limit * 2) {
        lost += waiting.length - limit;
        waiting = waiting.slice(-limit);
      }
      cancel ??= soon();
    },
    clear() {
      stop();
      waiting = [];
      lost = 0;
      publish(() => nothing);
    },
    stop,
  };
}

/** Holds the lines of a live log: it takes them as fast as they come and hands them on once a frame. */
export function useLogBuffer({ limit = 10_000 }: UseLogBufferOptions = {}): UseLogBufferReturn {
  const [kept, setKept] = useState(nothing);
  const [buffer] = useState(() => createBuffer(setKept));
  useEffect(() => buffer.use(limit), [buffer, limit]);
  useEffect(() => buffer.stop, [buffer]);
  return { ...kept, push: buffer.push, clear: buffer.clear };
}
