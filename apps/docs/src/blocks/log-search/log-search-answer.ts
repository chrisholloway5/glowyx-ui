import type { LogSearchEntry } from "./log-search-query";

export interface LogSearchRequest {
  query: string;
  window: { from: number; to: number };
  cursor?: string | undefined;
  signal: AbortSignal;
}

export interface LogSearchResult {
  entries: readonly LogSearchEntry[];
  cursor?: string | undefined;
  /** How many there are in all, where your server knows it. */
  total?: number | undefined;
  more: boolean;
}

export interface LogCount {
  /** When the stretch begins, in milliseconds. It ends where the next one begins. */
  at: number;
  count: number;
  /** How many of them are errors. */
  errors: number;
}

/** Nobody waits longer for an answer. */
export const PATIENCE = 30_000;

/** Why there is no answer: it took too long. */
export class LateError extends Error {}

/**
 * What your server answers to a question. It is refused when the server throws, when `read` can't use the
 * answer, and after half a minute. `signal` of the question ends with `parent`, or when it took too long.
 */
export async function answerOf<T>(
  ask: (signal: AbortSignal) => unknown,
  read: (answer: unknown) => T,
  parent: AbortSignal,
): Promise<T> {
  const question = new AbortController();
  const end = () => question.abort();
  parent.addEventListener("abort", end);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new LateError());
      end();
    }, PATIENCE);
  });
  try {
    return read(await Promise.race([ask(question.signal), late]));
  } finally {
    clearTimeout(timer);
    parent.removeEventListener("abort", end);
  }
}

/** A time that can be written, in milliseconds. */
export function timeOf(value: unknown): number | undefined {
  const time = value instanceof Date || typeof value === "string" ? +new Date(value) : value;
  return typeof time === "number" && Math.abs(time) <= 8.64e15 ? time : undefined;
}

/** Those that can be shown, each once, and none that is there already. */
export function entriesIn(
  list: unknown,
  there: readonly LogSearchEntry[] = [],
): readonly LogSearchEntry[] {
  if (!Array.isArray(list)) throw new TypeError("No list of entries.");
  const ids = new Set(there.map(({ id }) => id));
  return (list as (LogSearchEntry | null | undefined)[]).flatMap((entry) => {
    if (entry?.id === undefined || entry.id === null) return [];
    // JavaScript may bring a number for an id, and no text at all.
    const id = String(entry.id);
    if (ids.has(id)) return [];
    ids.add(id);
    return [{ ...entry, id, text: String(entry.text ?? "") }];
  });
}

export function resultOf(answer: unknown): LogSearchResult {
  const { entries, cursor, total, more } = (answer ?? {}) as Partial<LogSearchResult>;
  return {
    entries: entriesIn(entries),
    cursor,
    total: typeof total === "number" && total >= 0 ? total : undefined,
    more: more === true,
  };
}

export function countsOf(answer: unknown): readonly LogCount[] {
  if (!Array.isArray(answer)) throw new TypeError("No list of numbers.");
  const size = (value: unknown) => (typeof value === "number" && value > 0 ? value : 0);
  return (answer as (Partial<LogCount> | null | undefined)[])
    .flatMap((bar) => {
      const at = timeOf(bar?.at);
      if (at === undefined) return [];
      const errors = size(bar?.errors);
      return [{ at, errors, count: Math.max(size(bar?.count), errors) }];
    })
    .sort((a, b) => a.at - b.at);
}
