import { type DateFieldToken, normalizeDigits } from "./date-format.js";
import { type DateSegmentParts, dateRules } from "./date-segments.js";
import {
  addMonths,
  addYears,
  type DateMatcher,
  daysBetween,
  orderDateRange,
} from "./date-utils.js";
import { formatDuration } from "./duration-format.js";

/** What a field for two dates has to know beside each of them. Free of React. */

/** Both ends: "2026-12-24", "2026-12" or "2026-12-24T14:30". */
export interface WholeRange {
  start: string;
  end: string;
}

export interface ReadDateRangeOptions {
  /** The parts that a date has here, from `dateFieldOrder`. */
  tokens: readonly DateFieldToken[];
  locale: Intl.LocalesArgument;
  /** The reader's time, for a year of two digits and one left out. */
  now: string;
}

// Dashes, dots, tildes, a tab or a new line between two cells, a slash as in ISO 8601, and a short
// word between spaces: "to", "bis", "au", "hasta", "t/m". What isn't one gives halves that are no dates.
const between = /\s*(?:[-‐-―~〜～→/\t\n]|\.{2,3}|…|\s[\p{L}/]{1,5}\s)\s*/gu;

/**
 * Reads two dates out of one text, as they are copied from a mail, a sheet or a calendar:
 * "24/12/2026 – 28/12/2026", "from 24 to 28 December 2026", "2026-12-24/2026-12-28". `null` when it
 * holds no two of them.
 */
export function readDateRange(text: string, options: ReadDateRangeOptions): WholeRange | null {
  const { tokens, locale, now } = options;
  const typed = normalizeDigits(text.trim());
  // Nobody copies a page to fill in two dates, and each place for a cut costs four readings.
  if (typed.length > 120) return null;
  const rules = dateRules({ tokens, locale });
  const read = (text: string, parts: DateSegmentParts = {}) => {
    const found = rules.parse(text, parts, now);
    const value = found && rules.write(found);
    return found && value ? { parts: found, value } : null;
  };

  const cuts = Array.from(typed.matchAll(between), ({ 0: { length }, index }) => [
    typed.slice(0, index).trim(),
    typed.slice(index + length).trim(),
  ])
    // Both dates are about as long, so the cut in the middle is the likeliest.
    .sort(([a = "", b = ""], [c = "", d = ""]) =>
      Math.sign(Math.abs(a.length - b.length) - Math.abs(c.length - d.length)),
    );
  const hasYear = /\d{4}/;
  for (const [first = "", second = ""] of cuts) {
    if (!first || !second) continue;
    // What both dates share is written once: "24 – 28 December 2026" and "Dec 24 – 28, 2026".
    const isWhole = hasYear.test(first);
    const year = isWhole ? undefined : hasYear.exec(second)?.[0];
    const start =
      (year ? read(`${first} ${year}`) : read(first)) ??
      (isWhole ? null : (read(`${first} ${second.replace(/^\d+\.?/, "")}`) ?? read(first)));
    if (!start) continue;
    const end = read(second, start.parts) ?? read(`${first.replace(/\d+/g, "")} ${second}`);
    if (!end) continue;
    // "24 December – 3 January 2027" begins the year before.
    const isYearEarly = year && start.value > end.value;
    return {
      start: isYearEarly
        ? `${addYears(start.value.slice(0, 10), -1)}${start.value.slice(10)}`
        : start.value,
      end: end.value,
    };
  }
  // "from", "du", "vom": in some languages a word begins it. Later, as it may also be the month.
  const bare = typed.replace(/^\p{L}{1,8}\s+(?=\d)/u, "");
  return bare === typed ? null : readDateRange(bare, options);
}

/** How many days or months a range has, both its ends counted. */
export const countRange = ({ start, end }: WholeRange): number =>
  start.length === 7
    ? (Number(end.slice(0, 4)) - Number(start.slice(0, 4))) * 12 +
      Number(end.slice(5)) -
      Number(start.slice(5)) +
      1
    : daysBetween(start.slice(0, 10), end.slice(0, 10)) + 1;

/** "5 days" or "3 months". */
export const countText = (count: number, unit: "day" | "month", locale: Intl.LocalesArgument) =>
  new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).format(count);

/** The length in words: "5 days", "3 months", and with a time of day "3 days 20 hr". */
export function rangeLength(range: WholeRange, locale: Intl.LocalesArgument): string {
  const { start, end } = range;
  if (!start.includes("T"))
    return countText(countRange(range), start.length === 7 ? "month" : "day", locale);
  // As the clock on the wall shows it: which zone that is, the field doesn't know.
  const minutes = (Date.parse(`${end}Z`) - Date.parse(`${start}Z`)) / 60_000;
  return formatDuration(minutes, { unit: "minute", style: "short", locale });
}

// Not addDays, which reads and checks each date: with a slip in a year there are 60,000 of them.
const dayAfter = (date: string) =>
  new Date(Date.parse(`${date}T00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/** Whether a day between the two ends is taken, or a month between two months. */
export function hasTakenDay(range: WholeRange, taken: DateMatcher): boolean {
  const first = range.start.slice(0, 10);
  const last = range.end.slice(0, 10);
  if (countRange(range) < 3) return false;
  if (typeof taken === "function") {
    const next = first.length === 7 ? (month: string) => addMonths(month, 1) : dayAfter;
    for (let date = next(first); date < last; date = next(date)) if (taken(date)) return true;
    return false;
  }
  return taken.some((entry) => {
    const { start, end } =
      typeof entry === "string" ? { start: entry, end: entry } : orderDateRange(entry);
    return Boolean(start || end) && (!start || start < last) && (!end || end > first);
  });
}
