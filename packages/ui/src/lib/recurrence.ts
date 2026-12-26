import { formatDate, weekdayNames } from "./date-format.js";
import {
  addDays,
  addMonths,
  daysBetween,
  daysOfMonth,
  isPlainDate,
  monthOf,
  type PlainDate,
  type PlainDateTime,
  parseTime,
  startOfWeek,
  type Weekday,
  weekStartOf,
} from "./date-utils.js";
import { epochOf, type InstantLike, type TimeZoneId, toInstant, toWallTime } from "./time-zone.js";

/**
 * How something repeats: the part of iCalendar's repeat rules (RFC 5545) that people set by hand.
 * Everything counts in days on the clock of the event's own zone, so 9:00 stays 9:00 when the clocks
 * change, which adding 24 hours gets wrong.
 */

export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";

/** One weekday of a month: `{ week: -1, weekday: 5 }` is its last Friday. */
export interface RecurrenceNth {
  /** The first to the fourth, or -1 for the last. */
  week: 1 | 2 | 3 | 4 | -1;
  /** 0 (Sunday) to 6. */
  weekday: Weekday;
}

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  /** 2 is every second day, week, month or year. */
  interval: number;
  /** The days of a weekly rule. Default: the start's. */
  weekdays?: readonly Weekday[] | undefined;
  /**
   * The day of a monthly or yearly rule, 1 to 31, or -1 for the last day of the month. A month
   * without that day is left out. Default: the start's.
   */
  monthDay?: number | undefined;
  /** A weekday of the month, in place of `monthDay`. */
  nth?: RecurrenceNth | undefined;
  /** The month of a yearly rule, 1 to 12. It needs one beside `monthDay` or `nth`. Default: the start's. */
  month?: number | undefined;
  /** The last day on which it may happen. */
  until?: PlainDate | undefined;
  /** How often it happens in all, the start included. Either this or `until`. */
  count?: number | undefined;
  /** Where a week begins, which decides what every second week is. Default 1, Monday. */
  weekStartsOn?: Weekday | undefined;
}

/** A rule that says more than a RecurrenceRule can. Keep its text as it is. */
export interface UnsupportedRecurrence {
  /** The first part that isn't understood: "BYSETPOS=1". */
  unsupported: string;
  /** The rule, untouched. */
  text: string;
}

export interface RecurrenceTextOptions {
  /**
   * The event's zone. iCalendar writes the end of an event with a time as a moment in UTC, and the
   * zone says which day that is. Without it, the end is written as a day and read in UTC.
   */
  timeZone?: TimeZoneId | undefined;
}

export interface ParseRecurrenceOptions extends RecurrenceTextOptions {
  /** The event's start. With it, an end that comes earlier on its day than the event leaves the day out. */
  start?: PlainDate | PlainDateTime | InstantLike | undefined;
}

/** Something that repeats. */
export interface RecurrenceSeries {
  /**
   * The first time: a day, a wall-clock time ("2026-12-24T09:00") or a moment. The others are given
   * back in the same form. The first one always happens, also when the rule leaves its day out.
   */
  start: PlainDate | PlainDateTime | InstantLike;
  rule: RecurrenceRule;
  /** The days on which it is left out. They still count towards `count`. */
  except?: readonly PlainDate[] | undefined;
  /** The event's own zone, not the reader's. Needed as soon as a moment is involved. */
  timeZone?: TimeZoneId | undefined;
}

export interface ListOccurrencesOptions {
  /** At most so many. Default `1000`. */
  limit?: number | undefined;
}

/** The sentences of a rule. Names of days and months are written already. */
export interface RecurrenceLabels {
  /** Default "Every day", "Every 3 days". */
  daily: (interval: number) => string;
  /** Monday to Friday, every week. Default "Every weekday". */
  workdays: string;
  /** `days` is "Monday and Thursday", or empty when nobody knows the start. Default "Every 2 weeks on Monday and Thursday". */
  weekly: (interval: number, days: string, weekdays: readonly Weekday[]) => string;
  /** `day` is -1 for the last day, and `null` when nobody knows the start. Default "Every month on the 24th". */
  monthly: (interval: number, day: number | null) => string;
  /** Default "Every month on the last Friday". */
  monthlyNth: (interval: number, nth: RecurrenceNth, weekday: string) => string;
  /** `date` is "24 December", or empty when nobody knows the start. Default "Every year on 24 December". */
  yearly: (interval: number, date: string) => string;
  /** The last day of a month, once a year. Default "Every year on the last day of February". */
  yearlyLastDay: (interval: number, month: string) => string;
  /** Default "Every year on the fourth Thursday of November". */
  yearlyNth: (interval: number, nth: RecurrenceNth, weekday: string, month: string) => string;
  /** Default "Every day until 26 March 2027". */
  until: (sentence: string, date: string) => string;
  /** Default "Every day, 10 times". */
  times: (sentence: string, count: number) => string;
}

export interface DescribeRecurrenceOptions {
  /** The first time. It says which weekday or day it is when the rule doesn't. */
  start?: RecurrenceSeries["start"] | undefined;
  /** The zone of a start that is a moment. */
  timeZone?: TimeZoneId | undefined;
  /** Default: the environment's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own sentences. Those you leave out are English. */
  labels?: { [Name in keyof RecurrenceLabels]?: RecurrenceLabels[Name] | undefined } | undefined;
}

const frequencies = ["daily", "weekly", "monthly", "yearly"] as const;
const dayCodes = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

const isWhole = (value: unknown, from: number, to = Number.MAX_SAFE_INTEGER) =>
  Number.isInteger(value) && (value as number) >= from && (value as number) <= to;
const isMonthDay = (value: unknown) => value === -1 || isWhole(value, 1, 31);
const isNthWeek = (value: unknown) => value === -1 || isWhole(value, 1, 4);

/** What is wrong with a rule, or nothing. A wrong one would repeat never, or on other days than it says. */
function problemOf(rule: RecurrenceRule): string | undefined {
  const { frequency, interval, weekdays, monthDay, nth, month, until, count, weekStartsOn } = rule;
  const inMonth = frequency === "monthly" || frequency === "yearly";
  if (!frequencies.includes(frequency)) return `frequency ${JSON.stringify(frequency)}`;
  if (!isWhole(interval, 1)) return `interval ${interval}`;
  if (weekdays && (frequency !== "weekly" || !weekdays.every((day) => isWhole(day, 0, 6)))) {
    return `weekdays ${JSON.stringify(weekdays)} with frequency "${frequency}"`;
  }
  if (monthDay !== undefined && (!inMonth || nth || !isMonthDay(monthDay))) {
    return `monthDay ${monthDay}${nth ? " beside nth" : ` with frequency "${frequency}"`}`;
  }
  if (nth && (!inMonth || !isNthWeek(nth.week) || !isWhole(nth.weekday, 0, 6))) {
    return `nth ${JSON.stringify(nth)} with frequency "${frequency}"`;
  }
  if (month !== undefined && (frequency !== "yearly" || !isWhole(month, 1, 12))) {
    return `month ${month} with frequency "${frequency}"`;
  }
  // In iCalendar it would be that day of every month, or the first Friday of the year.
  if (frequency === "yearly" && month === undefined && (nth || monthDay !== undefined)) {
    return "a yearly rule with a day and no month";
  }
  if (until !== undefined && !isPlainDate(until)) return `until ${JSON.stringify(until)}`;
  if (count !== undefined && !isWhole(count, 1)) return `count ${count}`;
  if (until && count) return "until beside count";
  if (weekStartsOn !== undefined && !isWhole(weekStartsOn, 0, 6)) {
    return `weekStartsOn ${weekStartsOn}`;
  }
  return undefined;
}

function check(rule: RecurrenceRule): void {
  const problem = problemOf(rule);
  if (problem) throw new RangeError(`This can't be repeated: ${problem}`);
}

const wallPattern = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/;

function neededZone(timeZone: TimeZoneId | undefined): TimeZoneId {
  if (timeZone) return timeZone;
  throw new RangeError('A moment that repeats needs the timeZone of its clock: "Europe/Berlin"');
}

/** The day and the time on the event's own clock, whatever form it was given in. */
function readStart(start: RecurrenceSeries["start"], timeZone: TimeZoneId | undefined) {
  if (isPlainDate(start)) return { form: "date", day: start, time: "" } as const;
  const isWall = typeof start === "string" && wallPattern.test(start);
  const wall = isWall ? start : toWallTime(start, neededZone(timeZone), { seconds: true });
  const [day = "", time = ""] = wall.split("T");
  if (!isPlainDate(day) || !parseTime(time)) {
    throw new RangeError(`${JSON.stringify(start)} is not a day, a wall-clock time or a moment`);
  }
  return { form: isWall ? "wall" : "moment", day, time } as const;
}

/** The last day of a rule from iCalendar's text, or `null` when it is none. */
function readUntil(text: string, options: ParseRecurrenceOptions): PlainDate | null {
  const found = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?$/.exec(text);
  if (!found) return null;
  const [, year, month, date, hour, minute, second, utc] = found;
  let day = `${year}-${month}-${date}`;
  if (!isPlainDate(day)) return null;
  if (hour === undefined) return day;
  let time = `${hour}:${minute}:${second}`;
  if (!parseTime(time)) return null;
  const { start, timeZone } = options;
  if (utc && timeZone) {
    const wall = toWallTime(`${day}T${time}Z`, timeZone, { seconds: true });
    [day = "", time = ""] = wall.split("T");
  }
  const first = start === undefined ? "" : readStart(start, timeZone ?? "UTC").time;
  // The end is a moment. An event later on that day doesn't happen any more.
  return first > time ? addDays(day, -1) : day;
}

const codeOf = (code: string | undefined) => {
  const day = dayCodes.indexOf(code ?? "");
  return day < 0 ? null : (day as Weekday);
};

/** Puts one part of the text into the rule. `false` when it isn't one that people set by hand. */
function readPart(
  rule: RecurrenceRule,
  name: string,
  value: string,
  options: ParseRecurrenceOptions,
): boolean {
  const number = /^[+-]?\d+$/.test(value) ? Number(value) : Number.NaN;
  switch (name) {
    case "FREQ":
      return true;
    case "INTERVAL":
      rule.interval = number;
      return isWhole(number, 1);
    case "COUNT":
      rule.count = number;
      return isWhole(number, 1);
    case "UNTIL": {
      const until = readUntil(value, options);
      if (until) rule.until = until;
      return until !== null;
    }
    case "BYMONTH":
      rule.month = number;
      return rule.frequency === "yearly" && isWhole(number, 1, 12);
    case "BYMONTHDAY":
      rule.monthDay = number;
      return isMonthDay(number);
    case "WKST": {
      const day = codeOf(value);
      if (day !== null) rule.weekStartsOn = day;
      return day !== null;
    }
    case "BYDAY": {
      const nth = /^([+-]?\d+)([A-Z]{2})$/.exec(value);
      if (nth) {
        const [week, weekday] = [Number(nth[1]), codeOf(nth[2])];
        if (weekday === null || !isNthWeek(week)) return false;
        rule.nth = { week: week as RecurrenceNth["week"], weekday };
        return true;
      }
      const days = value.split(",").map(codeOf);
      if (days.includes(null)) return false;
      // "Every day, on Monday to Friday" is a week's rule in other words.
      if (rule.frequency === "daily" && rule.interval === 1) rule.frequency = "weekly";
      rule.weekdays = days as Weekday[];
      return rule.frequency === "weekly";
    }
    default:
      return false;
  }
}

/**
 * Reads the text of iCalendar, with or without "RRULE:" in front. What a RecurrenceRule can't say
 * comes back as `{ unsupported, text }`, never as a rule that is nearly the same: keep that text.
 */
export function parseRecurrence(
  text: string,
  options: ParseRecurrenceOptions = {},
): RecurrenceRule | UnsupportedRecurrence {
  // A long line is folded in a file: the next one begins with a space.
  const lines = text
    .replace(/\r?\n[ \t]/g, "")
    .trim()
    // From the first space of a row only: from each of them, a long row would take too long.
    .split(/(?<!\s)\s*\n\s*/);
  const refuse = (unsupported: string) => ({ unsupported, text });
  if (lines[1]) return refuse(lines[1]);
  const parts = (lines[0] ?? "")
    .toUpperCase()
    .replace(/^RRULE:/, "")
    .split(";")
    .filter(Boolean);
  const frequency = frequencies.find((one) => parts.includes(`FREQ=${one.toUpperCase()}`));
  if (!frequency) return refuse(parts.find((part) => part.startsWith("FREQ=")) ?? text);

  const rule: RecurrenceRule = { frequency, interval: 1 };
  const seen = new Set<string>();
  // The interval first: it decides whether a daily rule with weekdays is a weekly one.
  const isInterval = (part: string) => part.startsWith("INTERVAL=");
  const inOrder = [...parts.filter(isInterval), ...parts.filter((part) => !isInterval(part))];
  for (const part of inOrder) {
    const at = part.indexOf("=");
    const name = part.slice(0, at);
    if (seen.has(name) || !readPart(rule, name, part.slice(at + 1), options)) return refuse(part);
    seen.add(name);
  }
  // Each part is fine by itself, and together they say something else: the 13th that is a Friday.
  if (problemOf(rule)) return refuse(parts.join(";"));
  return rule;
}

/** Writes a rule as the text of iCalendar, without "RRULE:" in front: "FREQ=WEEKLY;BYDAY=MO,TH". */
export function formatRecurrence(
  rule: RecurrenceRule,
  options: RecurrenceTextOptions = {},
): string {
  check(rule);
  const { frequency, interval, weekdays, monthDay, nth, month, until, count, weekStartsOn } = rule;
  const parts = [`FREQ=${frequency.toUpperCase()}`];
  if (interval > 1) parts.push(`INTERVAL=${interval}`);
  if (month) parts.push(`BYMONTH=${month}`);
  if (monthDay) parts.push(`BYMONTHDAY=${monthDay}`);
  if (nth) parts.push(`BYDAY=${nth.week}${dayCodes[nth.weekday]}`);
  if (weekdays?.length) parts.push(`BYDAY=${weekdays.map((day) => dayCodes[day]).join(",")}`);
  if (count) parts.push(`COUNT=${count}`);
  if (until) {
    const { timeZone } = options;
    const end = timeZone ? `${toInstant(`${until}T23:59:59`, timeZone).slice(0, 19)}Z` : until;
    parts.push(`UNTIL=${end.replace(/[-:]/g, "")}`);
  }
  if (weekStartsOn !== undefined) parts.push(`WKST=${dayCodes[weekStartsOn]}`);
  return parts.join(";");
}

const weekdayOf = (day: PlainDate) => daysBetween(startOfWeek(day, 0), day) as Weekday;

/** The day of a month that a rule means, or `undefined` when the month has none. */
function dayInMonth(month: string, monthDay: number, nth: RecurrenceNth | undefined) {
  const days = daysOfMonth(month);
  if (!nth) return days.at(monthDay < 0 ? monthDay : monthDay - 1);
  const alike = days.filter((day) => weekdayOf(day) === nth.weekday);
  return alike.at(nth.week < 0 ? nth.week : nth.week - 1);
}

/** Whole months from the first day's month to another's. */
const monthsBetween = (from: PlainDate, to: PlainDate) =>
  (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
  Number(to.slice(5, 7)) -
  Number(from.slice(5, 7));

/** The days of a rule, the start's first, in order. Nobody asks for one before `from` or after `to`. */
function* daysOf(
  first: PlainDate,
  rule: RecurrenceRule,
  from: PlainDate,
  to: PlainDate,
): Generator<PlainDate> {
  const { frequency, interval, weekdays, monthDay, nth, month, count, weekStartsOn = 1 } = rule;
  yield first;
  const week = startOfWeek(first, weekStartsOn);
  const offsets = (weekdays?.length ? [...weekdays] : [weekdayOf(first)])
    .map((day) => (day - weekStartsOn + 7) % 7)
    .sort((a, b) => a - b);
  const day = monthDay ?? Number(first.slice(8));
  const months = interval * (frequency === "yearly" ? 12 : 1);
  const firstMonth = month
    ? `${first.slice(0, 5)}${String(month).padStart(2, "0")}`
    : monthOf(first);

  const turn = (k: number): [begins: string, days: (PlainDate | undefined)[]] => {
    if (frequency === "daily") {
      const one = addDays(first, k * interval);
      return [one, [one]];
    }
    if (frequency === "weekly") {
      const begins = addDays(week, k * interval * 7);
      return [begins, offsets.map((offset) => addDays(begins, offset))];
    }
    const begins = addMonths(firstMonth, k * months);
    return [begins, [dayInMonth(begins, day, nth)]];
  };

  // Without a count nobody needs to know how often it was before. One turn earlier, to be safe.
  const skipped =
    frequency === "daily"
      ? daysBetween(first, from) / interval
      : frequency === "weekly"
        ? daysBetween(week, from) / 7 / interval
        : monthsBetween(first, from) / months;
  let k = count ? 0 : Math.max(0, Math.floor(skipped) - 1);
  let last = first;
  for (let before = ""; ; k++) {
    const [begins, days] = turn(k);
    // Here and not where the days are used: a 31 February would never get there. The calendar ends
    // with the year 9999, where adding goes nowhere.
    if (begins > to || begins === before) return;
    before = begins;
    for (const one of days) {
      if (!one || one <= last) continue;
      last = one;
      yield one;
    }
  }
}

/**
 * The times at which something happens from one point to another, in order. A day as an end counts
 * with all its hours. A time as `to` doesn't belong to the window, so that two windows side by side
 * hold nothing twice.
 *
 * To see what is still going on, begin earlier by the length of the event.
 */
export function* listOccurrences(
  series: RecurrenceSeries,
  from: PlainDate | PlainDateTime | InstantLike,
  to: PlainDate | PlainDateTime | InstantLike,
  options: ListOccurrencesOptions = {},
): Generator<string, void, undefined> {
  const { rule, except = [], timeZone } = series;
  check(rule);
  const { form, day: first, time } = readStart(series.start, timeZone);
  const { until, count = Number.POSITIVE_INFINITY } = rule;
  let left = options.limit ?? 1000;

  /** A number that grows with time. For a moment it is exact also in the hour that comes twice. */
  const placeOf = (day: PlainDate, clock: string): number => {
    const wall = `${day}T${clock || "00:00"}`;
    return Date.parse(form === "moment" ? toInstant(wall, neededZone(timeZone)) : `${wall}Z`);
  };
  const ends = [from, to].map((end) => {
    const { form: written, day, time: clock } = readStart(end, timeZone);
    const isExact = form === "moment" && written === "moment";
    return { day, whole: written === "date", at: isExact ? epochOf(end) : placeOf(day, clock) };
  });
  const [low, high] = ends as [(typeof ends)[number], (typeof ends)[number]];
  // Where the clocks go back over midnight, as in St John's until 2011, a later moment can be on the
  // day before. So for a time as an end the days only say roughly where to look, and `at` decides.
  const firstDay = low.whole ? low.day : addDays(low.day, -1);
  const lastDay = high.whole ? high.day : addDays(high.day, 1);

  let nth = 0;
  for (const day of daysOf(first, rule, firstDay, lastDay)) {
    nth++;
    if (day > lastDay || nth > count || left <= 0) return;
    if (nth > 1 && until && day > until) return;
    if (day < firstDay || except.includes(day)) continue;
    const at = nth === 1 && form === "moment" ? epochOf(series.start) : placeOf(day, time);
    if ((!low.whole && at < low.at) || (!high.whole && at >= high.at)) continue;
    left--;
    if (form === "date") yield day;
    else if (form === "moment") yield new Date(at).toISOString();
    else yield `${day}T${time}`;
  }
}

const ordinals = { 1: "first", 2: "second", 3: "third", 4: "fourth", [-1]: "last" };
const suffixes: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" };
const every = (interval: number, unit: string) =>
  interval === 1 ? `Every ${unit}` : `Every ${interval} ${unit}s`;
const on = (sentence: string, days: string) => (days ? `${sentence} on ${days}` : sentence);

const english: RecurrenceLabels = {
  daily: (interval) => every(interval, "day"),
  workdays: "Every weekday",
  weekly: (interval, days) => on(every(interval, "week"), days),
  monthly: (interval, day) => {
    const suffix = suffixes[new Intl.PluralRules("en", { type: "ordinal" }).select(day ?? 0)];
    const name = day === -1 ? "the last day" : day ? `the ${day}${suffix ?? "th"}` : "";
    return on(every(interval, "month"), name);
  },
  monthlyNth: (interval, { week }, weekday) =>
    on(every(interval, "month"), `the ${ordinals[week]} ${weekday}`),
  yearly: (interval, date) => on(every(interval, "year"), date),
  yearlyLastDay: (interval, month) => on(every(interval, "year"), `the last day of ${month}`),
  yearlyNth: (interval, { week }, weekday, month) =>
    on(every(interval, "year"), `the ${ordinals[week]} ${weekday} of ${month}`),
  until: (sentence, date) => `${sentence} until ${date}`,
  times: (sentence, count) => `${sentence}, ${count === 1 ? "once" : `${count} times`}`,
};

/**
 * A rule as a sentence: "Every 2 weeks on Monday and Thursday until 26 March 2027". The names and
 * dates are the locale's. The words around them are English until you hand in `labels`.
 */
export function describeRecurrence(
  rule: RecurrenceRule,
  options: DescribeRecurrenceOptions = {},
): string {
  check(rule);
  const { locale, start, timeZone } = options;
  const say = Object.fromEntries(
    Object.entries(english).map(([name, own]) => [
      name,
      options.labels?.[name as keyof RecurrenceLabels] ?? own,
    ]),
  ) as unknown as RecurrenceLabels;
  const first = start === undefined ? undefined : readStart(start, timeZone).day;
  const { frequency, interval, nth, until, count } = rule;

  const names = weekdayNames(locale, "long", 0);
  const sentenceOf = (): string => {
    if (frequency === "daily") return say.daily(interval);
    if (frequency === "weekly") {
      const begins = weekStartOf(locale);
      const chosen = rule.weekdays?.length ? rule.weekdays : first ? [weekdayOf(first)] : [];
      const days = [...new Set(chosen)].sort(
        (a, b) => ((a - begins + 7) % 7) - ((b - begins + 7) % 7),
      );
      if (days.length === 7 && interval === 1) return say.daily(1);
      if (days.length === 5 && !days.includes(0) && !days.includes(6) && interval === 1) {
        return say.workdays;
      }
      const list = new Intl.ListFormat(locale as string | string[] | undefined);
      return say.weekly(interval, list.format(days.map((day) => names[day] as string)), days);
    }
    const weekday = nth ? (names[nth.weekday] as string) : "";
    const day = rule.monthDay ?? (first ? Number(first.slice(8)) : null);
    if (frequency === "monthly") {
      return nth ? say.monthlyNth(interval, nth, weekday) : say.monthly(interval, day);
    }
    const month = rule.month ?? (first ? Number(first.slice(5, 7)) : null);
    if (month === null) return say.yearly(interval, "");
    // A leap year, for 29 February.
    const inYear = `2024-${String(month).padStart(2, "0")}`;
    const monthName = formatDate(inYear, { locale, parts: { month: "long" } });
    if (nth) return say.yearlyNth(interval, nth, weekday, monthName);
    if (day === -1) return say.yearlyLastDay(interval, monthName);
    const date = day && daysOfMonth(inYear)[day - 1];
    if (!date) return say.yearly(interval, "");
    return say.yearly(
      interval,
      formatDate(date, { locale, parts: { month: "long", day: "numeric" } }),
    );
  };

  const sentence = sentenceOf();
  if (until) return say.until(sentence, formatDate(until, { locale, dateStyle: "long" }));
  return count ? say.times(sentence, count) : sentence;
}
