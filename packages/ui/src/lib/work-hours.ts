import {
  addDays,
  type DateMatcher,
  type DateRange,
  daysBetween,
  isInDateRange,
  matchesDate,
  orderDateRange,
  type PlainDate,
  startOfWeek,
  type Weekday,
} from "./date-utils.js";
import { formatDuration } from "./duration-format.js";
import { dayBounds, epochOf, type InstantLike, type TimeZoneId, toWallTime } from "./time-zone.js";

/**
 * The sums of rotas, time sheets and bookings. Lengths are taken between moments, so a night in which
 * the clocks change is as long as it was. All sums are whole minutes, and only formatHours makes
 * decimals of them, so that the days add up to the week.
 *
 * No law is in here: how long a rest or a week has to be is for the app to say. No "use client": a
 * server can count too.
 */

/** A shift, an entry of a time sheet or a booking. */
export interface WorkSpan {
  id: string;
  /** Whose time it is: a person's, or a room's. Without it nobody has the shift yet, and it clashes with none. */
  personId?: string | null | undefined;
  /** A moment, with its zone. From a time on a wall clock, make one with toInstant of Time Zone. */
  start: InstantLike;
  /** Without it the span is open: it still runs, and counts up to `now`. */
  end?: InstantLike | null | undefined;
  breakMinutes?: number | undefined;
}

export interface OpenSpanOptions {
  /** Up to when a span without an end counts. Needed when there is one: a server and a reader have two clocks. */
  now?: InstantLike | undefined;
}

export interface WorkSumOptions extends OpenSpanOptions {
  /** Whose midnight ends a day. */
  timeZone: TimeZoneId;
  /**
   * Where a shift over midnight counts. "split": each day has its own part. "start": all of it is on
   * the day it begins, as in most rotas. Default "split".
   */
  nights?: "split" | "start" | undefined;
}

export interface WorkSum {
  minutes: number;
  /** Whether a span without an end is in it, so that it still grows. */
  open: boolean;
}

const MINUTE = 60_000;

/** The minute that a clock shows at a moment, counted since 1970. What people compare has no seconds. */
const minuteOf = (instant: InstantLike) => Math.floor(epochOf(instant) / MINUTE);

/** From when to when, in minutes since 1970. An end before the start gives a span without a length. */
function boundsOf(span: WorkSpan, now: InstantLike | undefined): { start: number; end: number } {
  const until = span.end ?? now;
  if (until === undefined) {
    throw new RangeError(
      `The span ${JSON.stringify(span.id)} has no end: say up to when it counts, with \`now\``,
    );
  }
  const start = minuteOf(span.start);
  return { start, end: Math.max(start, minuteOf(until)) };
}

/** What is left of so many minutes after the break. */
const withoutBreak = (minutes: number, { breakMinutes }: WorkSpan) =>
  // `||` for the NaN of an empty field.
  Math.max(0, minutes - Math.max(0, Math.round(breakMinutes || 0)));

/**
 * The minutes of a span without its break, counted from the minute it begins to the one it ends. 0
 * when the break is longer than the span, or the end before the start.
 */
export function workedMinutes(span: WorkSpan, options: OpenSpanOptions = {}): number {
  const { start, end } = boundsOf(span, options.now);
  return withoutBreak(end - start, span);
}

/** The minutes of a span on each of its days. Together they are its workedMinutes. */
function partsOf(span: WorkSpan, options: WorkSumOptions): [PlainDate, number][] {
  const { timeZone, now, nights = "split" } = options;
  const { start, end } = boundsOf(span, now);
  const worked = withoutBreak(end - start, span);
  let date = toWallTime(start * MINUTE, timeZone).slice(0, 10);
  if (nights === "start") return [[date, worked]];
  const parts: [PlainDate, number][] = [];
  // Nobody knows when the break was, so each day bears its share. Rounded from the start of the span
  // and not day by day, or a minute would be lost between two of them.
  let before = 0;
  for (let at = start; parts.length === 0 || at < end; ) {
    const next = addDays(date, 1);
    // No day comes after 9999-12-31, so the last one takes the rest.
    const midnight = next === date ? end : minuteOf(dayBounds(date, timeZone).end);
    // Before `at` when the clocks went back over midnight: the hour that comes again is the next day's.
    const until = Math.min(end, Math.max(at, midnight));
    const sum = until < end ? Math.round((worked * (until - start)) / (end - start)) : worked;
    if (until > at || parts.length === 0) parts.push([date, sum - before]);
    before = sum;
    at = until;
    date = next;
  }
  return parts;
}

function sumBy(
  spans: readonly WorkSpan[],
  options: WorkSumOptions,
  keyOf: (date: PlainDate) => PlainDate,
): Map<PlainDate, WorkSum> {
  const sums = new Map<PlainDate, WorkSum>();
  for (const span of spans) {
    for (const [date, minutes] of partsOf(span, options)) {
      const key = keyOf(date);
      const sum = sums.get(key) ?? { minutes: 0, open: false };
      sums.set(key, { minutes: sum.minutes + minutes, open: sum.open || span.end == null });
    }
  }
  return new Map([...sums].sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * The minutes of each day that has a span, by its date and in order. A day without one isn't in it:
 * `sums.get(date)?.minutes ?? 0`. Give it one person's spans for that person's days. A break is
 * shared between the days of a night by their length.
 */
export function sumByDay(
  spans: readonly WorkSpan[],
  options: WorkSumOptions,
): Map<PlainDate, WorkSum> {
  return sumBy(spans, options, (date) => date);
}

export interface WeekSumOptions extends WorkSumOptions {
  /** The first day of a week, 0 (Sunday) to 6. Default 1. */
  weekStartsOn?: number | undefined;
}

/** The minutes of each week that has a span, by the date of the week's first day and in order. */
export function sumByWeek(
  spans: readonly WorkSpan[],
  options: WeekSumOptions,
): Map<PlainDate, WorkSum> {
  return sumBy(spans, options, (date) => startOfWeek(date, options.weekStartsOn ?? 1));
}

/**
 * The pairs in which one person, or one room, is taken twice, the span that begins first in front.
 * Spans that only touch don't overlap: one ends at 14:00 and the next begins at 14:00.
 */
export function findOverlaps<Span extends WorkSpan>(
  spans: readonly Span[],
  options: OpenSpanOptions = {},
): [Span, Span][] {
  const taken = spans
    .map((span) => ({ span, ...boundsOf(span, options.now) }))
    .filter(({ span, start, end }) => span.personId != null && end > start)
    .sort((a, b) => a.start - b.start);
  const pairs: [Span, Span][] = [];
  taken.forEach((first, i) => {
    for (let next = i + 1; next < taken.length; next++) {
      const second = taken[next];
      // By their start, so none of those behind it reaches into the first one either.
      if (!second || second.start >= first.end) break;
      if (second.span.personId === first.span.personId) pairs.push([first.span, second.span]);
    }
  });
  return pairs;
}

/**
 * The minutes between a span and the end of the last one that the same person had before it. 0 when
 * they overlap, `null` when there was none. `spans` may hold the span itself: it is known by its id,
 * also after it was moved.
 */
export function restBefore(
  span: WorkSpan,
  spans: readonly WorkSpan[],
  options: OpenSpanOptions = {},
): number | null {
  if (span.personId == null) return null;
  const from = minuteOf(span.start);
  let last: number | null = null;
  for (const other of spans) {
    if (other.personId !== span.personId || other.id === span.id) continue;
    const { start, end } = boundsOf(other, options.now);
    if (start <= from && end > start) last = Math.max(last ?? end, end);
  }
  return last === null ? null : Math.max(0, from - last);
}

/** The hours of a working day, or those of each weekday, 0 for Sunday: `{ 1: 8, 2: 4 }`. A day left out is free. */
export type HoursPerDay = number | { readonly [day in Weekday]?: number | undefined };

export interface Worker {
  id: string;
  /** Their own hours, where they aren't everybody's: part-time has its own hundred per cent. */
  hoursPerDay?: HoursPerDay | undefined;
}

/** Days off of one person, both ends included. Without an end it goes on. */
export interface Absence extends DateRange {
  personId: string;
  /** How much of each day is off: 0.5 for half days. Default 1. */
  share?: number | undefined;
}

export interface CapacityOptions {
  /** For all who have no hours of their own. */
  hoursPerDay: HoursPerDay;
  /** The weekdays off, 0 for Sunday, when the hours are one number. Default `[6, 0]`. */
  weekend?: readonly Weekday[] | undefined;
  /** Of anybody: only the person's own count. */
  absences?: readonly Absence[] | undefined;
  /** Days on which nobody works, where this person works. */
  holidays?: DateMatcher | undefined;
}

/** Days from the first to the last, both included. */
export interface WorkRange {
  start: PlainDate;
  end: PlainDate;
}

function daysOf(range: WorkRange): PlainDate[] {
  const { start, end } = orderDateRange(range) as WorkRange;
  return Array.from({ length: daysBetween(start, end) + 1 }, (_, i) => addDays(start, i));
}

const weekdayOf = (date: PlainDate) => new Date(`${date}T00:00Z`).getUTCDay() as Weekday;

/** The minutes somebody has on a day, not rounded: half of 7.25 hours is no whole minute. */
function minutesOn(date: PlainDate, person: Worker | undefined, options: CapacityOptions): number {
  const { weekend = [6, 0], absences = [], holidays } = options;
  if (matchesDate(date, holidays)) return 0;
  const hours = person?.hoursPerDay ?? options.hoursPerDay;
  const day = weekdayOf(date);
  const full = typeof hours === "number" ? (weekend.includes(day) ? 0 : hours) : (hours[day] ?? 0);
  const off = absences
    .filter((absence) => absence.personId === person?.id && isInDateRange(date, absence))
    .reduce((sum, { share = 1 }) => sum + share, 0);
  return full * 60 * Math.max(0, 1 - off);
}

/** The minutes a person has for work in a range of days, without days off, holidays and absences. */
export function capacityOf(person: Worker, range: WorkRange, options: CapacityOptions): number {
  return Math.round(daysOf(range).reduce((sum, date) => sum + minutesOn(date, person, options), 0));
}

export interface PlannedTask extends WorkRange {
  /** Left out where nobody has guessed yet, which isn't 0. */
  estimateMinutes?: number | null | undefined;
}

export interface LoadOptions extends CapacityOptions {
  /** Who does the tasks: their hours and absences count. */
  person?: Worker | undefined;
}

export interface WorkLoad {
  minutes: number;
  /** How many tasks in the range have no estimate. Say so beside the minutes. */
  unknown: number;
}

/**
 * The work that one person's tasks bring into a range of days. An estimate is spread over the task's
 * working days, by the hours of each, so a half day gets half. The ranges beside it get the rest, to
 * the minute. A task without any working day is spread over all its days: the work is still there.
 */
export function loadOf(
  tasks: readonly PlannedTask[],
  range: WorkRange,
  options: LoadOptions,
): WorkLoad {
  const { start, end } = orderDateRange(range) as WorkRange;
  const load: WorkLoad = { minutes: 0, unknown: 0 };
  for (const task of tasks) {
    const days = daysOf(task);
    if (!days.some((date) => date >= start && date <= end)) continue;
    const estimate = task.estimateMinutes ?? Number.NaN;
    if (!(estimate >= 0 && estimate < Number.POSITIVE_INFINITY)) {
      load.unknown++;
      continue;
    }
    let weights = days.map((date) => minutesOn(date, options.person, options));
    if (!weights.some((weight) => weight > 0)) weights = days.map(() => 1);
    let [before, upTo, total] = [0, 0, 0];
    days.forEach((date, i) => {
      total += weights[i] ?? 0;
      if (date < start) before = total;
      if (date <= end) upTo = total;
    });
    // Rounded at both ends of the range, which its neighbours round alike.
    const done = (weight: number) => Math.round(Math.round(estimate) * (weight / total));
    load.minutes += done(upTo) - done(before);
  }
  return load;
}

export interface FormatHoursOptions {
  /**
   * "clock": 7:30. "decimal": 7.5. "words": 7 hours 30 minutes, which a screen reader should get
   * beside the others, since it reads 7:30 as a time of day. Default "clock".
   */
  style?: "clock" | "decimal" | "words" | undefined;
  /** How many decimals are written, so that a column lines up. Default: up to two, as many as it takes. */
  digits?: number | undefined;
  /** Default: the environment's own. */
  locale?: Intl.LocalesArgument | undefined;
}

const formats = new Map<string, Intl.NumberFormat>();

/** Kept: a time sheet writes a hundred of them. */
function numberFormat(locale: Intl.LocalesArgument, digits: number | undefined): Intl.NumberFormat {
  const key = `${String(locale)} ${digits}`;
  const kept = formats.get(key);
  if (kept) return kept;
  const made = new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits ?? 0,
    maximumFractionDigits: digits ?? 2,
    // No "-0.0" for two minutes in a column with one decimal. TypeScript's ES2022 list lacks the word.
    signDisplay: "negative" as "auto",
  });
  formats.set(key, made);
  return made;
}

/** Writes minutes as hours. Below 0, as for hours that are missing, it has the language's minus in front. */
export function formatHours(minutes: number, options: FormatHoursOptions = {}): string {
  const { style = "clock", digits, locale } = options;
  const whole = Math.round(minutes);
  // A sum that isn't known is written by nobody: formatDuration says so while developing.
  if (style === "decimal" && Number.isFinite(whole)) {
    return numberFormat(locale, digits).format(whole / 60);
  }
  const text = formatDuration(Math.abs(whole), {
    unit: "minute",
    units: ["hour", "minute"],
    style: style === "words" ? "long" : "clock",
    locale,
  });
  if (!(whole < 0) || !text) return text;
  const sign = numberFormat(locale, digits)
    .formatToParts(-1)
    .find(({ type }) => type === "minusSign");
  return `${sign?.value ?? "-"}${text}`;
}
