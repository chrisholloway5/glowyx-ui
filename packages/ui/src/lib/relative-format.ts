import { type DateParts, type FormatDateOptions, formatDate } from "./date-format.js";
import {
  addDays,
  addMonths,
  clampDate,
  daysBetween,
  isPlainDate,
  type PlainDate,
} from "./date-utils.js";
import {
  dayBounds,
  epochOf,
  type InstantLike,
  localTimeZone,
  type TimeZoneId,
  toWallTime,
} from "./time-zone.js";

/**
 * "3 hours ago", "yesterday", "Today": times as people say them. Nothing here reads the clock. Now and
 * today are always handed in, so a server, a test and a browser say the same.
 */

export interface RelativeChangeOptions {
  /** Where it is yesterday or today. Default: the environment's own, so name it on a server. */
  timeZone?: TimeZoneId | undefined;
  /** From so many days away on it is the date. Default: never, it stays in words. */
  threshold?: number | undefined;
}

export interface FormatRelativeTimeOptions extends RelativeChangeOptions {
  /** The time it is. */
  now: InstantLike;
  /** Default: the environment's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** "long": 3 hours ago. "short": 3 hr. ago. "narrow": 3h ago. Default "long". */
  unitStyle?: "long" | "short" | "narrow" | undefined;
  /** "auto" says yesterday, today and tomorrow, "always" 1 day ago. Default "auto". */
  numeric?: "auto" | "always" | undefined;
  /** Says how long and not when: 3 hours. Default `false`. */
  elapsed?: boolean | undefined;
  /** How the date is written from `threshold` on. Default "medium": 24 Dec 2026. */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** For a text that stands alone: Yesterday. In a sentence it is yesterday. Default `false`. */
  standalone?: boolean | undefined;
}

export interface DayLabelOptions {
  /** The reader's day. */
  today: PlainDate;
  /** Default: the environment's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** How a day further away is written. The year is there only when it isn't this one. Default "long". */
  dateStyle?: FormatDateOptions["dateStyle"] | undefined;
  /** `false` for a label inside a sentence: yesterday. Default `true`: Yesterday. */
  standalone?: boolean | undefined;
}

export interface GroupByDayOptions {
  /** Whose days they are. At 23:30 in New York it is tomorrow in London. */
  timeZone: TimeZoneId;
  /** The order of the days. Default: as they come in the items. Inside a day the items keep theirs. */
  order?: "ascending" | "descending" | undefined;
}

export interface DayGroup<Item> {
  /** The day, for a key and for dayLabel. `null` for items without a time that can be read: they come last. */
  date: PlainDate | null;
  items: Item[];
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** So long after a moment it is still "now". */
const JUST_NOW = 45_000;
/** Up to so many full hours are said also when they lead into another day. */
const HOURS = 12;

type Unit = "minute" | "hour" | "day" | "week" | "month" | "year";

const formats = new Map<string, Intl.RelativeTimeFormat | Intl.NumberFormat>();

/** Kept by locale and options: making one takes as long as writing a hundred texts. */
function kept<Format extends Intl.RelativeTimeFormat | Intl.NumberFormat>(
  key: string,
  make: () => Format,
): Format {
  let format = formats.get(key) as Format | undefined;
  if (!format) {
    format = make();
    formats.set(key, format);
  }
  return format;
}

const relative = (
  locale: Intl.LocalesArgument,
  style: "long" | "short" | "narrow",
  numeric: "auto" | "always",
) =>
  kept(
    `${String(locale)} ${style} ${numeric}`,
    () => new Intl.RelativeTimeFormat(locale, { style, numeric }),
  );

/** Engines differ in the spaces, and a server's text has to be the browser's. */
const plainSpaces = (text: string) => text.replace(/\s/g, " ");

/** Scripts with capitals that begin a line. Georgian has some too, but writes whole words in them. */
const hasCapitals = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Armenian}]/u;

function capital(text: string, locale: Intl.LocalesArgument): string {
  const [first = ""] = text;
  if (!hasCapitals.test(first)) return text;
  const language = relative(locale, "long", "auto").resolvedOptions().locale;
  return first.toLocaleUpperCase(language) + text.slice(first.length);
}

interface Times {
  /** `null` for a day without a time. */
  at: number | null;
  now: number;
  zone: TimeZoneId;
}

function read(value: InstantLike | PlainDate, now: InstantLike, zone = localTimeZone()): Times {
  return { at: isPlainDate(value) ? null : epochOf(value), now: epochOf(now), zone };
}

const dayAt = (ms: number, zone: TimeZoneId): PlainDate => toWallTime(ms, zone).slice(0, 10);

const monthNumber = (date: PlainDate) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

/** How many times the calendar goes on by a month between two days: 1 from 31 January to 28 February. */
function fullMonths(from: PlainDate, to: PlainDate): number {
  const months = monthNumber(to) - monthNumber(from);
  return addMonths(from, months) > to ? months - 1 : months;
}

interface Distance {
  /** Without one it is now. */
  unit: Unit | null;
  /** Full units, never below 0. */
  count: number;
}

/** Between a moment and now, or `null` when days have to say it. */
function inHours({ at, now, zone }: Times): Distance | null {
  if (at === null) return null;
  const away = Math.abs(at - now);
  // A minute ahead is now as well: a server's clock and the reader's never agree, and a new comment
  // mustn't be "in 3 seconds".
  if (away < (at > now ? MINUTE : JUST_NOW)) return { unit: null, count: 0 };
  if (away < HOUR) return { unit: "minute", count: Math.max(1, Math.floor(away / MINUTE)) };
  const count = Math.floor(away / HOUR);
  if (count <= HOURS || (away < 26 * HOUR && dayAt(at, zone) === dayAt(now, zone))) {
    return { unit: "hour", count };
  }
  return null;
}

/** Between two days, the earlier first. */
function inDays(from: PlainDate, to: PlainDate): Distance {
  const days = daysBetween(from, to);
  if (days < 7) return { unit: "day", count: days };
  const months = fullMonths(from, to);
  if (months < 1) return { unit: "week", count: Math.floor(days / 7) };
  if (months < 12) return { unit: "month", count: months };
  return { unit: "year", count: Math.floor(months / 12) };
}

/**
 * How long ago or how soon, in the reader's language: "now", "3 hours ago", "yesterday", "in 2 weeks".
 * Takes a moment or a day such as "2026-12-24", which is never less than a day away: "today". Only
 * full units count, so 90 minutes are "1 hour ago". Yesterday is the calendar's: 23:00 seen at 1:00 is
 * "2 hours ago", and seen at 14:00 "yesterday". Throws a RangeError for what is neither.
 *
 * For a sentence, hand the whole text to your translation: `t("edited", { when: text })`.
 */
export function formatRelativeTime(
  value: InstantLike | PlainDate,
  options: FormatRelativeTimeOptions,
): string {
  const {
    locale,
    unitStyle = "long",
    numeric = "auto",
    threshold = Number.POSITIVE_INFINITY,
  } = options;
  const times = read(value, options.now, options.timeZone);
  const { at, now, zone } = times;

  const write = (): string => {
    let distance = inHours(times);
    let isPast = at !== null && at < now;
    if (!distance) {
      const day = at === null ? (value as PlainDate) : dayAt(at, zone);
      const today = dayAt(now, zone);
      if (Math.abs(daysBetween(today, day)) >= threshold) {
        return formatDate(day, { locale, dateStyle: options.dateStyle });
      }
      isPast = day < today;
      distance = isPast ? inDays(day, today) : inDays(today, day);
    }
    const { unit, count } = distance;
    // 0 has words in every language, and "in 0 days" isn't among those people use.
    if (count === 0) return relative(locale, unitStyle, "auto").format(0, unit ?? "second");
    if (options.elapsed && unit) {
      // A narrow month is an m, as a minute is.
      const unitDisplay = unit === "month" && unitStyle === "narrow" ? "short" : unitStyle;
      return kept(
        `${String(locale)} ${unit} ${unitDisplay}`,
        () => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay }),
      ).format(count);
    }
    // Only days have names. "Last month" is the one before this one, not the day a month ago.
    const format = relative(locale, unitStyle, unit === "day" ? numeric : "always");
    return format.format(isPast ? -count : count, unit ?? "second");
  };

  const text = plainSpaces(write());
  return options.standalone ? capital(text, locale) : text;
}

/** The first day after `today` on which a day is written in another way, or `null` when none is. */
function nextDay(day: PlainDate, today: PlainDate, threshold: number): PlainDate | null {
  const edge = Math.ceil(threshold);
  const away = Math.abs(daysBetween(today, day));
  let next: PlainDate;
  if (day <= today) {
    if (away >= threshold) return null;
    const { unit, count } = inDays(day, today);
    if (unit === "day") next = addDays(today, 1);
    else if (unit === "week") {
      next = clampDate(addDays(day, (count + 1) * 7), null, addMonths(day, 1));
    } else next = addMonths(day, (count + 1) * (unit === "year" ? 12 : 1));
    if (Number.isFinite(edge)) next = clampDate(next, null, addDays(day, edge));
  } else if (threshold <= 0) {
    return null;
  } else if (away >= threshold) {
    next = addDays(day, 1 - edge);
  } else {
    const { unit, count } = inDays(today, day);
    if (unit === "day") next = addDays(today, 1);
    else if (unit === "week") next = addDays(day, 1 - count * 7);
    else {
      const months = count * (unit === "year" ? 12 : 1);
      next = addDays(addMonths(day, -months), 1);
      // From 29, 30 and 31 January one month leads to 28 February too.
      while (addMonths(next, months) <= day) next = addDays(next, 1);
    }
  }
  // The calendar ends with the year 9999.
  return next > today ? next : null;
}

/**
 * The milliseconds until formatRelativeTime gives another text, at least 1, for a timer that wakes up
 * only then: hand it to `every` of useNow. Infinity when the text stays, as a date does. Pass the same
 * `timeZone` and `threshold` to both.
 */
export function nextRelativeChange(
  value: InstantLike | PlainDate,
  now: InstantLike,
  options: RelativeChangeOptions = {},
): number {
  const { threshold = Number.POSITIVE_INFINITY } = options;
  const times = read(value, now, options.timeZone);
  const { at, now: time, zone } = times;
  const midnight = (date: PlainDate) => Date.parse(dayBounds(date, zone).start) - time;

  const distance = inHours(times);
  if (at !== null && distance) {
    const { unit, count } = distance;
    if (unit === null) return at - time + JUST_NOW;
    const step = unit === "minute" ? MINUTE : HOUR;
    // Ahead, a full unit is over a moment after it is reached.
    if (at > time) return at - time - count * step + 1;
    const next = at - time + (count + 1) * step;
    if (unit === "minute" || count < HOURS) return next;
    // From 13 hours on they are said on the same day only.
    return Math.min(next, midnight(addDays(dayAt(time, zone), 1)));
  }

  const today = dayAt(time, zone);
  const day = at === null ? (value as PlainDate) : dayAt(at, zone);
  const next = nextDay(day, today, threshold);
  const wait = next === null ? Number.POSITIVE_INFINITY : midnight(next);
  // Before its day begins, a moment ahead comes near enough to be said in hours.
  const near = at === null || at < time ? wait : at - time - (HOURS + 1) * HOUR + 1;
  return Math.max(1, Math.min(wait, near));
}

const dayParts: Record<NonNullable<DayLabelOptions["dateStyle"]>, DateParts> = {
  full: { weekday: "long", day: "numeric", month: "long" },
  long: { day: "numeric", month: "long" },
  medium: { day: "numeric", month: "short" },
  short: { day: "numeric", month: "numeric" },
};

/**
 * What a day is called: "Today", "Yesterday", "Tomorrow", a weekday up to six days away, and the date
 * beyond, with its year only when it isn't this one.
 */
export function dayLabel(date: PlainDate, options: DayLabelOptions): string {
  const { today, locale, dateStyle = "long", standalone = true } = options;
  const days = daysBetween(today, date);
  let text: string;
  if (Math.abs(days) < 2) {
    text = plainSpaces(relative(locale, "long", "auto").format(days, "day"));
  } else if (Math.abs(days) < 7) {
    text = formatDate(date, { locale, parts: { weekday: "long" } });
  } else {
    const year = date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" as const };
    text = formatDate(date, { locale, parts: { ...dayParts[dateStyle], ...year } });
  }
  return standalone ? capital(text, locale) : text;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** What was said already: a list is grouped in every render. */
const said = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (said.has(message)) return;
  said.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

/**
 * The items by the day they happened on in a zone, for a list with a heading for each day. Cutting the
 * date out of an ISO text would give the days in Greenwich. Days without items aren't in it.
 * `getMoment` gives a moment or a day.
 */
export function groupByDay<Item>(
  items: readonly Item[],
  getMoment: (item: Item) => InstantLike | PlainDate | null | undefined,
  options: GroupByDayOptions,
): DayGroup<Item>[] {
  const { timeZone, order } = options;
  // An unknown zone is a mistake in the code, and not one of an item.
  toWallTime(0, timeZone);
  const groups = new Map<PlainDate | null, Item[]>();
  for (const item of items) {
    const moment = getMoment(item);
    let date: PlainDate | null = null;
    if (isPlainDate(moment)) date = moment;
    else {
      try {
        date = dayAt(epochOf(moment as InstantLike), timeZone);
      } catch (error) {
        warn(`groupByDay puts an item under null: ${(error as Error).message}.`);
      }
    }
    const group = groups.get(date);
    if (group) group.push(item);
    else groups.set(date, [item]);
  }

  const lost = groups.get(null);
  groups.delete(null);
  const days = [...groups].map(([date, items]): DayGroup<Item> => ({ date, items }));
  if (order) {
    const way = order === "ascending" ? 1 : -1;
    days.sort((a, b) => ((a.date ?? "") < (b.date ?? "") ? -way : way));
  }
  return lost ? [...days, { date: null, items: lost }] : days;
}
