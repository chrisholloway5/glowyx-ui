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

/** A number of milliseconds is larger than this, one of seconds smaller. */
const SECONDS = 1e11;

/** A time that can be read, or nothing. Many programs write the seconds since 1970, and not the milliseconds. */
function safeDate(value: unknown): string | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const number = typeof value === "number" || /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : 0;
  const date = new Date(number ? (number < SECONDS ? number * 1000 : number) : value);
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
const after = `${codes}\\s*[:|-]?\\s*`;
/** A level that shows it is one: in brackets, or with a colon or a bar behind it. */
const level = new RegExp(
  `^${codes}(?:\\[(${names})\\]|(${names})(?=${codes}\\s*[:|]))${after}`,
  "i",
);
/** A bare word. After a time it is a level, but a line of its own may begin with "Notice" or "Critical". */
const bare = (words: string, flags?: string) =>
  new RegExp(`^${codes}(${words})(?=${codes}(?:\\s|$))${after}`, flags);
const anyWord = bare(names, "i");
const capitals = bare(names.toUpperCase());
const source = new RegExp(`^${codes}\\[([\\w./-]+)\\]:?\\s+`);
const syslog = /^[A-Z][a-z]{2} [ \d]\d \d\d:\d\d:\d\d \S+ ([\w./-]+)(?:\[\d+\])?: /;

/** `key=value` and `key="a value"`, as logfmt writes. */
const pairs = /(?<![\w.-])([\w.-]+)=("(?:\\.|[^"\\])*"|[^\s"]*)/g;

const text = (value: unknown) => (typeof value === "string" ? value : undefined);

function fromJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

/** The fields of a line that is an object: JSON, or logfmt and nothing else beside it. */
function fieldsOf(line: string): Record<string, unknown> | undefined {
  if (line.startsWith("{")) return fromJson(line) as Record<string, unknown> | undefined;
  if (!/^[\w.-]+=/.test(line) || line.replace(pairs, "").trim()) return undefined;
  const found: Record<string, unknown> = {};
  for (const [, key = "", value = ""] of line.matchAll(pairs)) {
    found[key] = value.startsWith('"') ? (fromJson(value) ?? value.slice(1, -1)) : value;
  }
  return found;
}

/** A line of fields with a message. The fields without a place of their own stand behind it. */
function readFields(line: string): LogEntry | undefined {
  const found = fieldsOf(line);
  if (!found) return undefined;
  /** The first of the keys that can be read, which is taken out. */
  function take<T>(keys: string[], read: (value: unknown) => T | undefined): T | undefined {
    for (const key of keys) {
      const value = read(found?.[key]);
      if (value === undefined) continue;
      delete found?.[key];
      return value;
    }
    return undefined;
  }
  const message = take(["msg", "message"], text);
  if (message === undefined) return undefined;
  const entry: LogEntry = {
    id: nextId(),
    text: message,
    time: take(["time", "timestamp", "ts"], safeDate),
    level: take(["level", "severity", "lvl"], levelOf),
    source: take(["source", "service", "name"], text),
  };
  let traces = "";
  for (const [key, value] of Object.entries(found)) {
    const words = text(value);
    if (words?.includes("\n")) traces += `\n${key}=${words}`;
    else entry.text += ` ${key}=${words && !/[\s"]/.test(words) ? words : JSON.stringify(value)}`;
  }
  entry.text += traces;
  return entry;
}

/**
 * Reads one line: its time, level and source where they stand at its start, and JSON or logfmt with a
 * message. What it doesn't know stays in the text. A time without a zone counts as the reader's.
 */
export function parseLogLine(line: string): LogEntry {
  const object = readFields(line);
  if (object) return object;
  const entry: LogEntry = { id: nextId(), text: line };
  const fromSyslog = syslog.exec(line);
  if (fromSyslog) {
    entry.source = fromSyslog[1];
    return entry;
  }
  let rest = line;
  const when = times.exec(rest);
  const time = when && safeDate((when[1] ?? when[2] ?? "").replace(" ", "T").replace(",", "."));
  if (time) {
    entry.time = time;
    rest = rest.slice(when[0].length);
  }
  const how = level.exec(rest) ?? (time ? anyWord : capitals).exec(rest);
  if (how) {
    entry.level = levelOf(how[1] ?? how[2]);
    rest = rest.slice(how[0].length);
  }
  const from = (time || how) && source.exec(rest);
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
  let limit = 10_000;
  let cancel: (() => void) | undefined;

  const flush = () => {
    stop();
    const added = waiting;
    waiting = [];
    publish((kept) => {
      const all = kept.lines.concat(added);
      const over = Math.max(0, all.length - limit);
      return { lines: all.slice(over), dropped: kept.dropped + over };
    });
  };
  // A hidden page has no frames, also when it is hidden after one was asked for. Then the timer comes first.
  const soon = () => {
    const frame = requestAnimationFrame(flush);
    const timer = setTimeout(flush, 100);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  };
  const stop = () => {
    cancel?.();
    cancel = undefined;
  };

  return {
    use(next: number) {
      limit = next;
    },
    /** Lines may wait from before the component was hidden, or from before React's strict second start. */
    start() {
      if (waiting.length > 0) cancel ??= soon();
      return stop;
    },
    push(entries: LogEntry | string | readonly (LogEntry | string)[]) {
      for (const entry of Array.isArray(entries) ? entries : [entries as LogEntry | string]) {
        waiting.push(typeof entry === "string" ? parseLogLine(entry) : entry);
      }
      cancel ??= soon();
    },
    clear() {
      stop();
      waiting = [];
      publish(() => nothing);
    },
  };
}

/** Holds the lines of a live log: it takes them as fast as they come and hands them on once a frame. */
export function useLogBuffer({ limit = 10_000 }: UseLogBufferOptions = {}): UseLogBufferReturn {
  const [kept, setKept] = useState(nothing);
  const [buffer] = useState(() => createBuffer(setKept));
  useEffect(() => buffer.use(limit), [buffer, limit]);
  useEffect(() => buffer.start(), [buffer]);
  return { ...kept, push: buffer.push, clear: buffer.clear };
}
