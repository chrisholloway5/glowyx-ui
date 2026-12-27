import type { LogEntry } from "glowyx-ui";
import { fitsLogQuery, parseLogQuery } from "./log-search-query";

/** A line of a log, with what else it says. */
export type LogSearchEntry = LogEntry & { values?: Readonly<Record<string, string>> | undefined };

export interface LogSearchRequest {
  query: string;
  window: { from: number; to: number };
  cursor?: string | undefined;
  signal: AbortSignal;
}

export interface LogSearchResult {
  entries: readonly LogSearchEntry[];
  cursor?: string | undefined;
  total?: number | undefined;
  more: boolean;
}

export interface LogCount {
  at: number;
  count: number;
  errors: number;
}

const lines = [
  ["error", "checkout", "Payment was refused by the bank", "req-8812"],
  ["warn", "search", "slow request: 2.4 s for /search", "req-8813"],
  ["info", "mail", "Receipt sent", "req-8814"],
  ["info", "checkout", "Order placed", "req-8815"],
  ["error", "mail", 'Could not reach "smtp.example": timeout', "req-8816"],
  ["info", "search", "Index refreshed", "req-8817"],
] as const;

/** One entry every half minute, back from the end of the time: the same for the same time. */
function entriesIn({ from, to }: LogSearchRequest["window"]): LogSearchEntry[] {
  const step = 30_000;
  const end = to - (to % step);
  const count = Math.min(240, Math.max(0, Math.floor((end - from) / step)));
  return Array.from({ length: count }, (_, i) => {
    const time = end - i * step;
    const [level, service, text, request] = lines[(time / step) % lines.length] ?? lines[0];
    return {
      id: `entry-${time}`,
      time,
      level,
      source: service,
      text,
      values: { level, service, request },
    };
  });
}

const matching = ({ query, window }: Pick<LogSearchRequest, "query" | "window">) => {
  const asked = parseLogQuery(query);
  return entriesIn(window).filter((entry) => fitsLogQuery(asked, entry.text, entry.values ?? {}));
};

/** Stands for your server: searches sample entries. */
export async function searchSample(request: LogSearchRequest): Promise<LogSearchResult> {
  const found = matching(request);
  const start = Number(request.cursor ?? 0);
  const end = start + 25;
  return {
    entries: found.slice(start, end),
    total: found.length,
    more: end < found.length,
    cursor: end < found.length ? String(end) : undefined,
  };
}

/** Thirty stretches of the time, with how many entries each has. */
export async function countSample(request: Omit<LogSearchRequest, "cursor">): Promise<LogCount[]> {
  const found = matching(request);
  const { from, to } = request.window;
  const size = Math.max(1, (to - from) / 30);
  return Array.from({ length: 30 }, (_, i) => {
    const at = from + i * size;
    const inside = found.filter(({ time }) => Number(time) >= at && Number(time) < at + size);
    return {
      at,
      count: inside.length,
      errors: inside.filter(({ level }) => level === "error").length,
    };
  });
}
