import { type FormatDateOptions, formatDate } from "./date-format.js";
import {
  addDays,
  addMonths,
  type DateRange,
  isPlainDate,
  orderDateRange,
  type PlainDate,
  parseTime,
} from "./date-utils.js";
import { dayBounds, type InstantLike, localTimeZone, toWallTime } from "./time-zone.js";

/**
 * A condition on a date, such as "before 24 December 2026" or "in the last 7 days". The same functions
 * filter rows in a browser, give a server the range for its query and write the sentence for a chip.
 * Nothing here reads the clock: today is always handed in.
 */

/** "older" is more than so long ago. "last" and "next" count today. */
export type DateFilterOperator =
  "is" | "before" | "after" | "between" | "last" | "next" | "older" | "empty" | "not-empty";

/** What "last", "next" and "older" count in. A week is 7 days, wherever it begins. */
export type DateFilterUnit = "day" | "week" | "month" | "year";

/**
 * A condition as plain JSON, for an address or a saved view. One that isn't whole, such as "before"
 * without its date, matches everything.
 */
export interface DateFilterValue {
  /** Another text is an operator of a newer version: it matches everything and is kept as it is. */
  operator: DateFilterOperator | (string & {});
  /** For "is", "before" and "after". */
  date?: PlainDate | null | undefined;
  /** For "between". Both ends belong to it. */
  start?: PlainDate | null | undefined;
  end?: PlainDate | null | undefined;
  /** For "last", "next" and "older": a whole number from 1 on. */
  amount?: number | null | undefined;
  /** Default "day". */
  unit?: DateFilterUnit | undefined;
}

export interface DateFilterContext {
  /** The day it is for whoever filters: "last 7 days" ends with it. */
  today: PlainDate;
  /** Whose days they are, for cells and queries with a time. Default: the environment's own, so name it on a server. */
  timeZone?: string | undefined;
}

/** What a cell can hold: a day, a date-time without a zone, a moment, or nothing. */
export type DateFilterCell = InstantLike | null | undefined;

/** The moments of a condition, for `at >= from && at < before`. `null` is an open side. */
export interface DateFilterMoments {
  from: string | null;
  /** The first moment that no longer belongs to it. */
  before: string | null;
}

/** The first and the last day of so many units that end, or begin, with today. */
function period(today: PlainDate, amount: number, unit: DateFilterUnit, ahead: boolean) {
  const sign = ahead ? 1 : -1;
  const other =
    unit === "month" || unit === "year"
      ? addMonths(today, sign * amount * (unit === "year" ? 12 : 1))
      : addDays(today, sign * amount * (unit === "week" ? 7 : 1));
  // As many days as it says, today with them.
  const last = addDays(other, -sign);
  return ahead ? { start: today, end: last } : { start: last, end: today };
}

const units: readonly unknown[] = ["day", "week", "month", "year"] satisfies DateFilterUnit[];

/**
 * The days a condition means, both ends with it, for a column of plain dates: `{ start: null, end:
 * "2026-12-23" }` for "before 24 December". `null` for "empty" and "not-empty", and for a condition that
 * isn't whole or isn't known, which matches everything.
 */
export function dateFilterDays(
  value: DateFilterValue | null | undefined,
  { today }: Pick<DateFilterContext, "today">,
): DateRange | null {
  if (!value) return null;
  const { operator, date, start, end, amount, unit = "day" } = value;
  switch (operator) {
    case "is":
      return isPlainDate(date) ? { start: date, end: date } : null;
    case "before":
      return isPlainDate(date) ? { start: null, end: addDays(date, -1) } : null;
    case "after":
      return isPlainDate(date) ? { start: addDays(date, 1), end: null } : null;
    case "between":
      return isPlainDate(start) && isPlainDate(end) ? orderDateRange({ start, end }) : null;
    case "last":
    case "next":
    case "older": {
      if (!Number.isInteger(amount) || Number(amount) < 1 || !units.includes(unit)) return null;
      const count = Number(amount);
      if (operator !== "older") return period(today, count, unit, operator === "next");
      // "More than 30 days ago" leaves out the day that is 30 days ago.
      const { start: first } = period(today, count, unit, false);
      return { start: null, end: addDays(first, -2) };
    }
    default:
      return null;
  }
}

/** Whether a condition says something. One that doesn't, matches everything. */
export function isWholeDateFilter(value: DateFilterValue | null | undefined): boolean {
  const { operator } = value ?? {};
  // Which day it is changes nothing here.
  return (
    operator === "empty" ||
    operator === "not-empty" ||
    dateFilterDays(value, { today: "2000-01-01" }) !== null
  );
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let hasWarned = false;

/** Once for all: a column of 10,000 texts has one mistake. */
function warnOf(cell: unknown): void {
  if (hasWarned) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  hasWarned = true;
  console.warn(
    `Glowyx UI: a date filter found ${JSON.stringify(cell) ?? String(cell)} in a cell, which is no date such as "2026-12-24", no moment such as "2026-12-24T14:30:00Z" and no number of milliseconds. It counts as empty.`,
  );
}

/** The day of a cell in a zone, or `null` when it has none. */
function dayOf(cell: DateFilterCell, timeZone: string | undefined): PlainDate | null {
  if (cell === null || cell === undefined || cell === "") return null;
  if (typeof cell === "string") {
    if (isPlainDate(cell)) return cell;
    // Without a zone it is what some clock showed, and that clock's day is the right one. Databases
    // write it with a space too, and with parts of a second.
    const [day, time] = String(cell).split(/[T ]/);
    if (isPlainDate(day) && parseTime(time?.replace(/(:\d\d:\d\d)\.\d+$/, "$1"))) return day;
  }
  try {
    return toWallTime(cell, timeZone ?? localTimeZone()).slice(0, 10);
  } catch (error) {
    // A zone nobody knows is a mistake in the code, and not in the cell.
    if (String(error).includes("time zone")) throw error;
    warnOf(cell);
    return null;
  }
}

/**
 * Whether a cell meets a condition. The cell is a day, or a moment that counts on its day in
 * `timeZone`: 23:30 in New York is not tomorrow. A cell without a date meets "empty" alone.
 */
export function matchesDateFilter(
  value: DateFilterValue | null | undefined,
  cell: DateFilterCell,
  context: DateFilterContext,
): boolean {
  if (!isWholeDateFilter(value)) return true;
  const day = dayOf(cell, context.timeZone);
  if (value?.operator === "empty") return day === null;
  if (day === null) return false;
  const { start, end } = dateFilterDays(value, context) ?? { start: null, end: null };
  return (!start || day >= start) && (!end || day <= end);
}

/**
 * The moments of a condition for a database: `at >= from AND at < before`. A day lasts from its first
 * moment to the first of the next one, also when it has 23 or 25 hours. `null` where `dateFilterDays`
 * is: ask for `at IS NULL` or `IS NOT NULL` then, or for nothing.
 */
export function dateFilterRange(
  value: DateFilterValue | null | undefined,
  context: DateFilterContext,
): DateFilterMoments | null {
  const days = dateFilterDays(value, context);
  if (!days) return null;
  const { timeZone = localTimeZone() } = context;
  return {
    from: days.start && dayBounds(days.start, timeZone).start,
    before: days.end && dayBounds(days.end, timeZone).end,
  };
}

/** The sentences for each operator. Dates and periods in them are written already. */
export interface DateFilterSentences {
  /** Default "is 24 December 2026". */
  is: (date: string) => string;
  /** Default "is before 24 December 2026". */
  before: (date: string) => string;
  /** Default "is after 24 December 2026". */
  after: (date: string) => string;
  /** Default "is between 1 December 2026 and 24 December 2026". */
  between: (start: string, end: string) => string;
  /** Default "is in the last 7 days". `amount` and `unit` are for languages that bend the words. */
  last: (period: string, amount: number, unit: DateFilterUnit) => string;
  /** Default "is in the next 7 days". */
  next: (period: string, amount: number, unit: DateFilterUnit) => string;
  /** Default "is more than 30 days ago". */
  older: (period: string, amount: number, unit: DateFilterUnit) => string;
  /** Default "is empty". */
  empty: string;
  /** Default "is not empty". */
  "not-empty": string;
}

export interface DescribeDateFilterOptions {
  /** Default: the environment's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** How dates are written. Default "long": 24 December 2026. */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** Your own sentences. Those you leave out are English. */
  labels?:
    | { [Name in keyof DateFilterSentences]?: DateFilterSentences[Name] | undefined }
    | undefined;
}

const english: DateFilterSentences = {
  is: (date) => `is ${date}`,
  before: (date) => `is before ${date}`,
  after: (date) => `is after ${date}`,
  between: (start, end) => `is between ${start} and ${end}`,
  last: (period) => `is in the last ${period}`,
  next: (period) => `is in the next ${period}`,
  older: (period) => `is more than ${period} ago`,
  empty: "is empty",
  "not-empty": "is not empty",
};

/**
 * The condition in words, to stand behind the column's name: "is before 24 December 2026". An empty
 * text for one that isn't whole, and the operator itself for one that isn't known.
 */
export function describeDateFilter(
  value: DateFilterValue | null | undefined,
  options: DescribeDateFilterOptions = {},
): string {
  if (!value?.operator) return "";
  const { locale, dateStyle = "long", labels } = options;
  const { operator, amount, unit = "day" } = value;
  // Its name may come from an address, and be "constructor".
  if (!Object.hasOwn(english, operator)) return operator;
  if (!isWholeDateFilter(value)) return "";
  const known = operator as DateFilterOperator;
  const say = <Name extends keyof DateFilterSentences>(name: Name) =>
    (labels?.[name] ?? english[name]) as DateFilterSentences[Name];
  const write = (date: PlainDate | null | undefined) =>
    date ? formatDate(date, { locale, dateStyle }) : "";
  switch (known) {
    case "is":
    case "before":
    case "after":
      return say(known)(write(value.date));
    case "between": {
      const { start, end } = orderDateRange({ start: value.start ?? null, end: value.end ?? null });
      return say("between")(write(start), write(end));
    }
    case "last":
    case "next":
    case "older": {
      const count = Number(amount);
      const style = { style: "unit", unit, unitDisplay: "long" } as const;
      return say(known)(new Intl.NumberFormat(locale, style).format(count), count, unit);
    }
    default:
      return say(known);
  }
}
