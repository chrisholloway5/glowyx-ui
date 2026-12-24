import {
  type DateFieldPart,
  type DateFieldToken,
  formatDate,
  parseTypedDate,
  parseTypedTime,
} from "./date-format.js";
import {
  addMonths,
  compareDates,
  daysBetween,
  isPlainDate,
  localeOf,
  type PlainDate,
  type PlainDateTime,
  parseTime,
} from "./date-utils.js";

/**
 * The sums behind useDateSegments: a date or a time as parts of which some may be missing.
 * Kept free of "use client" and of React.
 */

type Locale = Intl.LocalesArgument;

/** What is filled in. `hour` counts to 23 on every clock, and `dayPeriod` is 0 for AM and 1 for PM. */
export type DateSegmentParts = { [Part in DateFieldPart]?: number | undefined };

/** Why what stands in the parts is no value, or one that isn't allowed. */
export type DateSegmentProblem = "incomplete" | "impossible" | "too-early" | "too-late";

/** How the parts and the value depend on each other. Dates and times have theirs already. */
export interface DateSegmentRules {
  /** The parts of a value, or `null` when it is none that can be shown. */
  read: (value: string) => DateSegmentParts | null;
  /** The value, or `null` while a part is missing or there is no such day. */
  write: (parts: DateSegmentParts) => string | null;
  /** What becomes of the parts when the focus leaves them, such as 31 February. */
  settle: (parts: DateSegmentParts) => DateSegmentParts;
  /** The smallest and the largest number of a part, between which the arrow keys go round. */
  limits: (part: DateFieldPart, parts: DateSegmentParts) => readonly [min: number, max: number];
  /** The largest number that may be typed. The focus moves on when no further digit could fit. */
  most: (part: DateFieldPart) => number;
  /** Where the arrow keys begin in an empty part. `now` is the reader's time: "2026-12-24T14:30:05". */
  start: (part: DateFieldPart, now: PlainDateTime) => number;
  /** A part in words, for screen readers: "December", "2 PM". */
  say: (part: DateFieldPart, parts: DateSegmentParts) => string;
  /** The parts with a pasted text in them, or `null` when it can't be read. */
  parse: (text: string, parts: DateSegmentParts, now: PlainDateTime) => DateSegmentParts | null;
}

export interface DateRulesOptions {
  tokens: readonly DateFieldToken[];
  locale: Locale;
  min?: string | null | undefined;
  max?: string | null | undefined;
  /** How many minutes an arrow key adds. */
  step?: number | undefined;
  /** Where empty parts begin, instead of now. */
  startAt?: string | null | undefined;
}

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

export const hasPart = (tokens: readonly DateFieldToken[], part: DateFieldPart) =>
  tokens.some(({ type }) => type === part);

/** The parts of the field that aren't filled in, in its order. */
export const missingParts = (tokens: readonly DateFieldToken[], parts: DateSegmentParts) =>
  tokens.flatMap(({ type }) => (type !== "literal" && parts[type] === undefined ? [type] : []));

/** How many days the month has: 31 while it isn't known, and 29 in February without a year. */
function daysIn({ year = 2000, month }: DateSegmentParts): number {
  if (month === undefined) return 31;
  const first = `${pad(year, 4)}-${pad(month)}-01`;
  // December of the year 9999 has no next month.
  return month === 12 ? 31 : daysBetween(first, addMonths(first, 1));
}

/** Reads "2026-12-24", "2026-12", "2026-12-24T14:30", "14:30" and those with seconds. */
function readValue(value: string): DateSegmentParts | null {
  const at = value.indexOf("T");
  const isTime = at < 0 && value.includes(":");
  const date = isTime ? "" : at < 0 ? value : value.slice(0, at);
  const time = isTime ? value : at < 0 ? "" : value.slice(at + 1);
  const parts: DateSegmentParts = {};
  if (date || !time) {
    if (!isPlainDate(date.length === 7 ? `${date}-01` : date)) return null;
    const [year, month, day] = date.split("-").map(Number);
    Object.assign(parts, { year, month, day });
  }
  if (time || at >= 0) {
    const read = parseTime(time);
    if (!read) return null;
    const { hours: hour, minutes: minute, seconds } = read;
    Object.assign(parts, { hour, minute, dayPeriod: hour < 12 ? 0 : 1 });
    if (time.length > 5) parts.second = seconds;
  }
  return parts;
}

/**
 * The value of the parts. What it held beyond the parts of the field, such as seconds or the day of a
 * month, stays in it: cutting it off would change what nobody touched.
 */
function writeValue(tokens: readonly DateFieldToken[], parts: DateSegmentParts): string | null {
  if (missingParts(tokens, parts).length > 0) return null;
  const { year, month, day, hour, minute = 0, second } = parts;
  let date = "";
  if (year !== undefined && month !== undefined) {
    date = `${pad(year, 4)}-${pad(month)}`;
    if (day !== undefined) {
      // One that isn't shown can't be mended by the reader.
      date += `-${pad(hasPart(tokens, "day") ? day : Math.min(day, daysIn(parts)))}`;
      if (!isPlainDate(date)) return null;
    }
  }
  if (hour === undefined) return date || null;
  const time = [hour, minute, ...(second === undefined ? [] : [second])].map((n) => pad(n));
  return (date && `${date}T`) + time.join(":");
}

/** Compares as far as both go: a day counts as a limit for all of its hours. But "18:00" is 18:00:00. */
const compare = (seen: string, limit: string) => {
  const exact = /:\d\d$/.test(limit) ? `${limit}:00` : limit;
  const length = Math.min(seen.length, exact.length);
  return compareDates(seen.slice(0, length), exact.slice(0, length));
};

/**
 * Whether a value is outside its limits, as far as the field shows it. A time whose `min` is after its
 * `max` has the night between them.
 */
export function limitProblem(
  tokens: readonly DateFieldToken[],
  value: string,
  min: string | null | undefined,
  max: string | null | undefined,
): "too-early" | "too-late" | null {
  const isTime = !hasPart(tokens, "year");
  const timeLength = hasPart(tokens, "second") ? 8 : hasPart(tokens, "minute") ? 5 : 2;
  const dateLength = hasPart(tokens, "day") ? 10 : 7;
  const seen = isTime
    ? value.slice(value.indexOf("T") + 1).slice(0, timeLength)
    : value.slice(0, hasPart(tokens, "hour") ? 11 + timeLength : dateLength);
  const early = Boolean(min) && compare(seen, min as string) < 0;
  const late = Boolean(max) && compare(seen, max as string) > 0;
  if (isTime && min && max && min > max && early !== late) return null;
  return early ? "too-early" : late ? "too-late" : null;
}

/** "26" as a year: from 80 years ago to 19 ahead, or a century earlier when that is too late for `max`. */
export function wholeYear(typed: number, now: PlainDateTime, max?: string | null): number {
  const last = Number(now.slice(0, 4)) + 19;
  const year = last - ((((last - typed) % 100) + 100) % 100);
  return max && year > Number(max.slice(0, 4)) ? year - 100 : year;
}

const kept = new Map<string, unknown>();

/** What Intl says about a language doesn't change, and asking is slow. */
function once<Value>(what: string, locale: Locale, make: () => Value): Value {
  const key = `${what} ${String(locale)}`;
  if (!kept.has(key)) kept.set(key, make());
  return kept.get(key) as Value;
}

/** A number in the locale's digits, as Intl writes it in a date. */
export function writeDigits(text: string, locale: Locale): string {
  const digits = once("digits", locale, () => {
    const { format } = new Intl.NumberFormat(locale, { useGrouping: false });
    return Array.from({ length: 10 }, (_, digit) => format(digit));
  });
  return text.replace(/\d/g, (digit) => digits[Number(digit)] ?? digit);
}

/** AM and PM as the locale writes them. */
export const dayHalves = (locale: Locale): readonly [am: string, pm: string] =>
  once("halves", locale, () => {
    const format = new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      hourCycle: "h12",
      timeZone: "UTC",
    });
    const [am, pm] = [9, 15].map(
      (hour) =>
        format.formatToParts(hour * 3_600_000).find(({ type }) => type === "dayPeriod")?.value,
    );
    return [am ?? "AM", pm ?? "PM"];
  });

const monthNames = (locale: Locale, month: "long" | "short") =>
  once(month, locale, () =>
    Array.from({ length: 12 }, (_, i) =>
      formatDate(`2026-${pad(i + 1)}`, { locale, parts: { month } }),
    ),
  );

/** Without accents and capitals. Korean comes apart into its letters, so half a syllable is a beginning. */
const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\s.]/g, "")
    .toLowerCase();

/** The numbers of the months whose name begins with these letters. */
export function monthsBy(letters: string, locale: Locale): number[] {
  const start = fold(letters);
  const [long, short] = [monthNames(locale, "long"), monthNames(locale, "short")];
  // A name with a digit in it, as in Japanese, isn't typed by letters.
  return long.flatMap((name, i) =>
    start &&
    [name, short[i] ?? ""].some((one) => !/\p{Nd}/u.test(one) && fold(one).startsWith(start))
      ? [i + 1]
      : [],
  );
}

/** Which half of the day the letters mean: "p", "PM", or the locale's own. */
export function halfBy(letters: string, locale: Locale): 0 | 1 | undefined {
  const typed = fold(letters);
  const [am, pm] = dayHalves(locale).map((half) => typed && fold(half).startsWith(typed));
  if (am !== pm) return am ? 0 : 1;
  return typed === "a" ? 0 : typed === "p" ? 1 : undefined;
}

/** What a part shows. */
export function writePart(
  part: DateFieldPart,
  value: number,
  locale: Locale,
  onClockTo12: boolean,
): string {
  if (part === "dayPeriod") return dayHalves(locale)[value === 0 ? 0 : 1];
  const shown = part === "hour" && onClockTo12 ? value % 12 || 12 : value;
  return writeDigits(pad(shown, part === "year" ? 4 : 2), locale);
}

/** The parts with one of them set. The hour and the half of the day move each other. */
export function withPart(
  tokens: readonly DateFieldToken[],
  parts: DateSegmentParts,
  part: DateFieldPart,
  value: number | undefined,
): DateSegmentParts {
  const next = { ...parts, [part]: value };
  const to12 = hasPart(tokens, "dayPeriod");
  if (part === "hour" && value === undefined) {
    if (!to12) next.dayPeriod = undefined;
  } else if (part === "hour" && value !== undefined) {
    // An hour typed before AM or PM is known says nothing about them.
    if (!to12 || parts.dayPeriod !== undefined || value > 11) next.dayPeriod = value < 12 ? 0 : 1;
  } else if (part === "dayPeriod" && value !== undefined && parts.hour !== undefined) {
    next.hour = (parts.hour % 12) + 12 * value;
  }
  // With nothing left to see, what isn't seen goes too.
  const shown = tokens.flatMap(({ type }) => (type === "literal" ? [] : [type]));
  return shown.every((type) => next[type] === undefined) ? {} : next;
}

/** An hour as it was typed. On a clock to 12, 12 is the first of its half, and 14 is 2 PM. */
export function typedHour(typed: number, { dayPeriod }: DateSegmentParts, to12: boolean): number {
  if (!to12 || typed > 12) return typed;
  return (typed % 12) + (typed > 0 && dayPeriod === 1 ? 12 : 0);
}

/** What Page Up and Page Down add. */
const leaps: DateSegmentParts = { year: 10, month: 3, day: 7, hour: 3 };

/** The number an arrow key goes to from `value`: round the part, and never into the next one. */
export function nextNumber(
  part: DateFieldPart,
  value: number,
  [min, max]: readonly [min: number, max: number],
  by: 1 | -1,
  { step = 1, leap = false }: { step?: number | undefined; leap?: boolean | undefined } = {},
): number {
  const from = Math.min(Math.max(value, min), max);
  const own = part === "minute" ? Math.min(Math.max(1, Math.trunc(step) || 1), 60) : 1;
  const grid = leap && (part === "minute" || part === "second") ? Math.ceil(15 / own) * own : own;
  if (grid > 1) {
    // To the next full step, not a step further: from 14:07 by quarters to 14:15.
    const next =
      by > 0 ? (Math.floor(from / grid) + 1) * grid : (Math.ceil(from / grid) - 1) * grid;
    return next > max ? min : next < min ? Math.floor(max / grid) * grid : next;
  }
  const next = from + by * (leap ? (leaps[part] ?? 1) : 1);
  // Years don't go round, nor does a part without an end.
  if (part === "year" || max === Number.POSITIVE_INFINITY)
    return Math.min(Math.max(next, min), max);
  const size = max - min + 1;
  return min + ((((next - min) % size) + size) % size);
}

/** Two texts of which the one is a date and the other a time, wherever a gap allows it. */
function splits(text: string): [string, string][] {
  return Array.from(text.matchAll(/T(?=\d)|[\s,،]+/g), ({ 0: gap, index }) => [
    text.slice(0, index),
    text.slice(index + gap.length),
  ]);
}

/** The rules of a date, a time, or both, by the parts the field shows. */
export function dateRules(options: DateRulesOptions): DateSegmentRules {
  const { tokens, locale, min, max, step, startAt } = options;
  const has = (part: DateFieldPart) => hasPart(tokens, part);
  const to12 = has("dayPeriod");

  const readDay = (text: string, today: PlainDate) =>
    readValue(parseTypedDate(text, { locale, today }).value ?? "");

  /** A month alone: "2026-12", "12/2026", "12/26", "December 2026". */
  const readMonth = (text: string, today: PlainDate) => {
    const [, a = "", b = ""] =
      /^\s*(\d{1,4})[^\p{L}\d]+(\d{1,4})[^\p{L}\d]*$/u.exec(text.replace(/[年月년월]/g, " ")) ?? [];
    if (!a) return readDay(/\p{L}/u.test(text) ? `1 ${text}` : "", today);
    const [year, month] = a.length === 4 ? [a, b] : [b, a];
    if (month.length > 2 || (year.length !== 2 && year.length !== 4)) return null;
    const whole = year.length === 4 ? Number(year) : wholeYear(Number(year), today, max);
    return readValue(`${pad(whole, 4)}-${pad(Number(month))}`);
  };

  const readDate = (text: string, today: PlainDate): DateSegmentParts | undefined => {
    if (has("day")) return readDay(text, today) ?? undefined;
    const { year, month } = readMonth(text, today) ?? readDay(text, today) ?? {};
    return month === undefined ? undefined : { year, month };
  };

  const readTime = (text: string, dayPeriod?: number): DateSegmentParts | undefined => {
    const { value, halfMissing } = parseTypedTime(text, { locale, hourCycle: to12 ? 12 : 24 }) as {
      value?: string | undefined;
      halfMissing?: true | undefined;
    };
    const read = value && readValue(value);
    if (!read) return;
    if (has("second")) read.second ??= 0;
    if (!halfMissing) return read;
    // Neither AM nor PM was in the text: the one that stands there stays.
    return { ...read, dayPeriod, hour: typedHour(read.hour ?? 0, { dayPeriod }, true) };
  };

  return {
    read: (value) => {
      const read = readValue(value);
      if (read?.hour !== undefined && has("second")) read.second ??= 0;
      return read;
    },
    write: (parts) => writeValue(tokens, parts),
    settle: (parts) => {
      const { day, month } = parts;
      if (day === undefined || month === undefined) return parts;
      const last = daysIn(parts);
      return day > last ? { ...parts, day: last } : parts;
    },
    limits: (part, parts) => {
      switch (part) {
        case "year":
          return [Number(min?.slice(0, 4) ?? 1), Number(max?.slice(0, 4) ?? 9999)];
        case "month":
          return [1, 12];
        case "day":
          return [1, daysIn(parts)];
        case "hour":
          return [0, to12 && parts.dayPeriod === undefined && parts.hour !== undefined ? 11 : 23];
        case "dayPeriod":
          return [0, 1];
        default:
          return [0, 59];
      }
    },
    most: (part) => {
      // On a clock to 12 people also type 13 to 19. Not 20 to 23: "230" is half past two there.
      if (part === "hour") return to12 ? 19 : 23;
      return { year: 9999, month: 12, day: 31, dayPeriod: 1, minute: 59, second: 59 }[part];
    },
    start: (part, now) => {
      const begin = has("year") ? now : now.slice(11);
      const at = limitProblem(tokens, begin, min, max);
      // Each text goes before the one in front of it, as far as it says something about the part.
      const texts = [now, at && (at === "too-early" ? min : max), startAt];
      const parts = Object.assign({}, ...texts.map((text) => text && readValue(text)));
      const number = (parts as DateSegmentParts)[part] ?? 0;
      const by = Math.min(Math.max(1, Math.trunc(step ?? 1) || 1), 60);
      return part === "minute" ? Math.floor(number / by) * by : number;
    },
    say: (part, parts) => {
      const value = parts[part];
      if (value === undefined) return "";
      if (part === "month") return monthNames(locale, "long")[value - 1] ?? "";
      if (part === "hour" && to12 && parts.dayPeriod !== undefined) {
        // "2:00 PM" without its minutes, so that the half is heard with the hour.
        return once(`say ${value}`, locale, () =>
          new Intl.DateTimeFormat(locale, { hour: "numeric", hourCycle: "h12", timeZone: "UTC" })
            .format(value * 3_600_000)
            .replace(/\s/g, "\u00a0"),
        );
      }
      return part === "dayPeriod"
        ? writePart(part, value, locale, to12)
        : writeDigits(String(part === "hour" && to12 ? value % 12 || 12 : value), locale);
    },
    parse: (text, parts, now) => {
      const typed = text.trim();
      // A moment of another zone may be another day here.
      if (/T\d.*(Z|[+-]\d\d:?\d\d)$/i.test(typed)) return null;
      const today = now.slice(0, 10);
      const date = has("year") ? readDate(typed, today) : undefined;
      if (date) return { ...parts, ...date };
      const time = has("hour") ? readTime(typed, parts.dayPeriod) : undefined;
      if (time) return { ...parts, ...time };
      for (const [first, second] of splits(typed)) {
        const day = has("year") ? readDate(first, today) : undefined;
        const hour = readTime(second, parts.dayPeriod);
        // A field for one of the two still has to know that the other was one.
        const isDay = day ?? parseTypedDate(first, { locale, today }).value;
        if (isDay && hour) return { ...parts, ...day, ...(has("hour") && hour) };
      }
      return null;
    },
  };
}

export interface DateSegmentRun<Segment> {
  dir: "ltr" | "rtl";
  segments: Segment[];
}

const rightToLeft = /^(Arab|Hebr|Thaa|Syrc|Nkoo|Adlm|Rohg)$/;

/** Which way a language is written. */
export const directionOf = (locale: Locale): "ltr" | "rtl" =>
  once("dir", locale, () =>
    rightToLeft.test(localeOf(locale).maximize().script ?? "") ? "rtl" : "ltr",
  );

/** Whether the day of a date in digits stands on the right. Arabic marks its dates so, Hebrew and Persian don't. */
const isDateMirrored = (locale: Locale) =>
  once("mirrored", locale, () =>
    /[\u200f\u061c]/.test(
      formatDate("2026-12-24", {
        locale,
        parts: { year: "numeric", month: "2-digit", day: "2-digit" },
      }),
    ),
  );

/**
 * The parts in the pieces that a line may break between: a date and a time. In a language from right
 * to left each has its own direction, since digits run from left to right there too.
 */
export function runsOf<Segment extends { type: DateFieldPart | "literal" }>(
  segments: readonly Segment[],
  locale: Locale,
): DateSegmentRun<Segment>[] {
  const rtl = directionOf(locale) === "rtl";
  const kindOf = (type: string | undefined) => {
    if (type === undefined || type === "literal") return;
    if (type === "year" || type === "month" || type === "day") return "date";
    return rtl && type === "dayPeriod" ? "half" : "time";
  };
  const runs: (DateSegmentRun<Segment> & { kind: string | undefined })[] = [];
  segments.forEach((segment, i) => {
    const last = runs.at(-1);
    const before = last?.kind;
    const after = kindOf(segments.slice(i).find(({ type }) => type !== "literal")?.type);
    const isText = segment.type === "literal";
    // A text between two pieces hangs on the first, where the digits of both run the same way.
    const kind = isText && rtl && before !== after ? undefined : isText ? before : after;
    if (last && last.kind === kind) last.segments.push(segment);
    else {
      const mirrored = rtl && kind !== "time" && (kind !== "date" || isDateMirrored(locale));
      runs.push({ kind, dir: mirrored ? "rtl" : "ltr", segments: [segment] });
    }
  });
  return runs.map(({ dir, segments }) => ({ dir, segments }));
}

// Here, since the prebuilt styles.css looks for classes in lib and not in hooks.
export const dateSegmentClasses = {
  // The widest texts of the part lie on top of each other, unseen, so that it never changes its width.
  part: "relative inline-grid justify-items-center whitespace-pre tabular-nums",
  room: "invisible col-start-1 row-start-1",
  input:
    "absolute inset-0 size-full min-w-0 cursor-[inherit] appearance-none rounded-[inherit] border-0 bg-transparent p-0 text-center text-inherit caret-transparent outline-none selection:bg-transparent selection:text-inherit placeholder:text-inherit placeholder:opacity-100 disabled:opacity-100",
  literal: "whitespace-pre",
};
