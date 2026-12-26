import { formatDate, formatTimeOfDay, type HourCycle } from "./date-format.js";
import { addDays, addMonths, addYears, isPlainDate, minutesToTime, monthOf } from "./date-utils.js";
import {
  dayBounds,
  epochOf,
  type InstantLike,
  nextClockChange,
  type TimeZoneId,
  timeZoneOffset,
  toInstant,
  toWallTime,
} from "./time-zone.js";

/** The five parts of a schedule, in the order they are written in. */
export type CronPart = "minute" | "hour" | "dayOfMonth" | "month" | "weekday";

/**
 * When something runs: the numbers each part allows, in order, or `null` for a star. With both a day
 * of the month and a weekday it runs on the days that are either.
 */
export interface CronSchedule {
  /** 0 to 59. */
  minute: readonly number[] | null;
  /** 0 to 23. */
  hour: readonly number[] | null;
  /** 1 to 31. */
  dayOfMonth: readonly number[] | null;
  /** 1 (January) to 12. */
  month: readonly number[] | null;
  /** 0 (Sunday) to 6. */
  weekday: readonly number[] | null;
}

/** What is wrong with a text. One of `schedule` and `error` is there. */
export type ParsedCron =
  | { schedule: CronSchedule; error?: undefined }
  | { schedule?: undefined; error: "empty" }
  | {
      schedule?: never | undefined;
      /** There aren't five parts. */
      error: "fields";
      /** The first part that is missing. Left out when there are too many. */
      field?: CronPart | undefined;
      /** How many there are. */
      count: number;
    }
  | {
      schedule?: never | undefined;
      /** A number is outside its part. */
      error: "range";
      field: CronPart;
      /** The number, as it was written. */
      text: string;
      min: number;
      max: number;
    }
  | {
      schedule?: never | undefined;
      /** Something that isn't cron, or that only some schedulers know. */
      error: "syntax";
      /** Left out for a word such as "@reboot", which stands for all five. */
      field?: CronPart | undefined;
      /** What can't be read: "L", "9-5", "@reboot". */
      text: string;
    };

const parts: readonly CronPart[] = ["minute", "hour", "dayOfMonth", "month", "weekday"];
const limits: Record<CronPart, readonly [min: number, max: number]> = {
  minute: [0, 59],
  hour: [0, 23],
  dayOfMonth: [1, 31],
  month: [1, 12],
  weekday: [0, 6],
};
const names: { [Part in CronPart]?: readonly string[] } = {
  // The empty one is month 0, so that the place of a name is its number.
  month: ["", ..."jan feb mar apr may jun jul aug sep oct nov dec".split(" ")],
  weekday: "sun mon tue wed thu fri sat".split(" "),
};
const words: Readonly<Record<string, string>> = {
  "@hourly": "0 * * * *",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@weekly": "0 0 * * 0",
  "@monthly": "0 0 1 * *",
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
};

const steps = (from: number, to: number, step = 1) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

/** One part of the text: its numbers, `null` for a star, or what is wrong with it. */
function readPart(text: string, field: CronPart): number[] | null | ParsedCron {
  const [min, max] = limits[field];
  const wrong = (text: string): ParsedCron => ({ error: "syntax", field, text });
  // Sunday is 7 as well as 0.
  const top = field === "weekday" ? 7 : max;
  const found = new Set<number>();
  let isStar = false;
  for (const entry of text.split(",")) {
    const read = /^(?:\*|(\d+|[a-z]{3})(?:-(\d+|[a-z]{3}))?)(?:\/(\d+))?$/i.exec(entry);
    if (!read) return wrong(signIn(entry) ?? (entry || text));
    const [, first, last, by] = read;
    const numbers: number[] = [];
    for (const one of [first, last]) {
      if (one === undefined) continue;
      const isNumber = /^\d/.test(one);
      let number = isNumber ? Number(one) : (names[field]?.indexOf(one.toLowerCase()) ?? -1);
      if (number < 0) return wrong(one);
      // Friday to Sunday: a name at the end is the 7. Sunday to Sunday is one day, and not eight.
      if (!isNumber && number === 0 && numbers[0]) number = 7;
      if (number < min || number > top) return { error: "range", field, text: one, min, max };
      numbers.push(number);
    }
    // No part has 60 numbers behind its first, so a longer step does no more. One of 309 digits is Infinity.
    const step = by === undefined ? 1 : Math.min(Number(by), 60);
    if (step === 0) return wrong(entry);
    const from = numbers[0] ?? min;
    const to = numbers[1] ?? (first === undefined || by !== undefined ? max : from);
    if (from > to && numbers.length > 1) return wrong(entry);
    if (first === undefined && step === 1) isStar = true;
    for (const number of steps(from, Math.max(from, to), step)) {
      found.add(field === "weekday" ? number % 7 : number);
    }
  }
  return isStar ? null : [...found].sort((a, b) => a - b);
}

/** The last day, the nearest weekday, the nth one, "any" and a hash: only some schedulers know them. */
function signIn(entry: string): string | undefined {
  // Not the letters of a name, as in "wed".
  return /[lwh?#]/i.exec(entry.replace(/[a-z]{3}/gi, ""))?.[0]?.toUpperCase();
}

/**
 * The same schedule in one form: numbers in order, and a star for all of them. Throws for a number
 * that its part doesn't have.
 */
function normal(schedule: CronSchedule): CronSchedule {
  const made = {} as Record<CronPart, readonly number[] | null>;
  for (const part of parts) {
    const [min, max] = limits[part];
    const own = schedule[part];
    const list =
      own &&
      [...new Set(own.map((n) => (part === "weekday" && n === 7 ? 0 : n)))].sort((a, b) => a - b);
    if (list?.length === 0 || list?.some((n) => !Number.isInteger(n) || n < min || n > max)) {
      throw new RangeError(`${part}: [${own}] are not numbers from ${min} to ${max}`);
    }
    made[part] = list;
  }
  const isFull = (part: CronPart) => made[part]?.length === limits[part][1] - limits[part][0] + 1;
  // Either of the two is enough, so one that takes every day makes the other nothing.
  if (isFull("dayOfMonth") || isFull("weekday")) {
    made.dayOfMonth = null;
    made.weekday = null;
  }
  for (const part of parts) if (isFull(part)) made[part] = null;
  return made;
}

/**
 * Reads a schedule of five parts, such as "30 9 * * 1-5", with lists, ranges, steps and the names of
 * months and weekdays, or a word such as "@daily". Says what is wrong with any other text, and in
 * which part.
 */
export function parseCron(text: string): ParsedCron {
  const typed = text.trim();
  if (!typed) return { error: "empty" };
  if (typed.startsWith("@") && !/\s/.test(typed)) {
    const word = words[typed.toLowerCase()];
    return word ? parseCron(word) : { error: "syntax", text: typed };
  }
  const texts = typed.split(/\s+/);
  const count = texts.length;
  if (count !== parts.length) return { error: "fields", field: parts[count], count };
  const schedule = {} as Record<CronPart, readonly number[] | null>;
  for (const [i, part] of parts.entries()) {
    const read = readPart(texts[i] as string, part);
    if (read && "error" in read) return read;
    schedule[part] = read as number[] | null;
  }
  return { schedule: normal(schedule) };
}

/** A list of numbers in as few characters as lists, ranges and steps allow. */
function shorten(list: readonly number[]): string {
  // The shortest text of the first so many numbers, from the shortest ones before it.
  const best = [""];
  for (let end = 1; end <= list.length; end++) {
    const last = list[end - 1] as number;
    let shortest = "";
    for (let start = end - 1; start >= 0; start--) {
      const first = list[start] as number;
      const step = start < end - 1 ? (list[start + 1] as number) - first : 1;
      // From here on back, no more even steps.
      if (start < end - 2 && step !== (list[start + 2] as number) - (list[start + 1] as number)) {
        break;
      }
      const own = first === last ? `${last}` : `${first}-${last}${step > 1 ? `/${step}` : ""}`;
      const text = best[start] ? `${best[start]},${own}` : own;
      if (!shortest || text.length < shortest.length) shortest = text;
    }
    best.push(shortest);
  }
  return best.at(-1) as string;
}

/** Writes a schedule in five parts, as short as it can be: "30 9 * * 1-5". */
export function formatCron(schedule: CronSchedule): string {
  const made = normal(schedule);
  const isEither = made.dayOfMonth !== null && made.weekday !== null;
  return parts
    .map((part) => {
      const list = made[part];
      if (!list) return "*";
      const [min, max] = limits[part];
      const text = shorten(list);
      const step = stepOf(list);
      // Some schedulers take a step behind a star for a star, and run on days that are both.
      const canStar = !(isEither && (part === "dayOfMonth" || part === "weekday"));
      if (!canStar || !step || list[0] !== min || (list.at(-1) as number) + step <= max)
        return text;
      const star = `*/${step}`;
      const isEven = (max - min + 1) % step === 0;
      return star.length < text.length || (star.length === text.length && isEven) ? star : text;
    })
    .join(" ");
}

/** By how much each number is larger than the one before, when that is the same for all. */
function stepOf(list: readonly number[]): number | null {
  const step = (list[1] ?? 0) - (list[0] ?? 0);
  return list.length > 1 && list.every((n, i) => i === 0 || n - (list[i - 1] as number) === step)
    ? step
    : null;
}

/** What a sentence is made of, each already written by its own label. */
export interface CronSentenceParts {
  times: string;
  /** The hours in which `times` holds, when they aren't all. */
  between?: string | undefined;
  days?: string | undefined;
  months?: string | undefined;
}

/**
 * The words of describeCron. A `list` is written already: "09:00 and 17:00". The numbers beside it
 * are for a language in which the words around it change with them.
 */
export interface CronLabels {
  /** Default "Every minute". */
  everyMinute: string;
  /**
   * Default "Every 15 minutes". When the steps don't come out even at 60 they begin anew in each hour:
   * "Every 7 minutes after each full hour".
   */
  everyMinutes: (step: number, isEven: boolean) => string;
  /** Default "Every minute from 10 to 20 past each hour". */
  minuteRange: (from: number, to: number) => string;
  /** Default "At 5 and 35 minutes past each hour". */
  minutes: (list: string, minutes: readonly number[]) => string;
  /** Default "Every hour", or "Every 2 hours". */
  everyHours: (step: number) => string;
  /** Default "At 09:00 and 17:00". */
  times: (list: string, times: readonly string[]) => string;
  /** Default "from 09:00 to 17:45", for a part of the day. */
  between: (from: string, to: string) => string;
  /** Default "every day". Stands behind a time only. */
  everyDay: string;
  /** Several in a row. Default "Monday to Friday", also for days and months. */
  range: (first: string, last: string) => string;
  /** Default "every Monday", or the list alone when it holds a range: "Monday to Friday". */
  weekdays: (list: string, weekdays: readonly number[]) => string;
  /** Default "on day 1 of the month", or "on days 1 and 15 of the month". */
  days: (list: string, days: readonly number[]) => string;
  /** Default "every 2 days from day 1 of the month". */
  everyDays: (step: number) => string;
  /** Default "on 1 January". */
  dates: (list: string) => string;
  /** Cron runs on either of the two, not on both. Default "on day 13 of the month or every Friday". */
  either: (days: string, weekdays: string) => string;
  /** Default "in January and July", or "from March to October". */
  months: (list: string, months: readonly number[]) => string;
  /**
   * Puts the parts together. Only `times` is always there. Default "Every 15 minutes from 09:00 to
   * 17:45, Monday to Friday, in July".
   */
  sentence: (parts: CronSentenceParts) => string;
}

const isRow = (list: readonly number[]) => list.length > 2 && stepOf(list) === 1;
/** Monday first, so that Saturday and Sunday stand beside each other. */
const weekOrder = (day: number) => (day + 6) % 7;

const english: CronLabels = {
  everyMinute: "Every minute",
  everyMinutes: (step, isEven) => `Every ${step} minutes${isEven ? "" : " after each full hour"}`,
  minuteRange: (from, to) => `Every minute from ${from} to ${to} past each hour`,
  minutes: (list, [first, ...others]) =>
    `At ${list} ${first === 1 && others.length === 0 ? "minute" : "minutes"} past each hour`,
  everyHours: (step) => (step === 1 ? "Every hour" : `Every ${step} hours`),
  times: (list) => `At ${list}`,
  between: (from, to) => `from ${from} to ${to}`,
  everyDay: "every day",
  range: (first, last) => `${first} to ${last}`,
  weekdays: (list, days) => (days.length < 3 || !hasRow(days) ? `every ${list}` : list),
  days: (list, days) => `on ${days.length > 1 ? "days" : "day"} ${list} of the month`,
  everyDays: (step) => `every ${step} days from day 1 of the month`,
  dates: (list) => `on ${list}`,
  either: (days, weekdays) => `${days} or ${weekdays}`,
  months: (list, months) => (isRow(months) ? `from ${list}` : `in ${list}`),
  sentence: ({ times, between, days, months }) =>
    [between ? `${times} ${between}` : times, days, months].filter(Boolean).join(", "),
};

/** The numbers in rows without a gap: 1, 2, 3, 5 are two of them. */
function rowsOf(list: readonly number[]): number[][] {
  const rows: number[][] = [];
  for (const number of list) {
    const row = rows.at(-1);
    if (row && row.at(-1) === number - 1) row.push(number);
    else rows.push([number]);
  }
  return rows;
}

const hasRow = (days: readonly number[]) =>
  rowsOf(days.map(weekOrder).sort((a, b) => a - b)).some(({ length }) => length > 2);

export interface DescribeCronOptions {
  /** The language of names, times and lists. Default: the environment's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** 12 for AM and PM, or 24. Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** Your own words. Those you leave out are English. */
  labels?: { [Name in keyof CronLabels]?: CronLabels[Name] | undefined } | undefined;
}

/** More times than this make a list that nobody reads. */
const FEW = 6;

/**
 * Says a schedule in words: "At 09:30, Monday to Friday". Names and times come in the language of
 * `locale`; the words around them are English until you give others.
 */
export function describeCron(schedule: CronSchedule, options: DescribeCronOptions = {}): string {
  const { locale, hourCycle } = options;
  const given = Object.entries(options.labels ?? {}).filter(([, label]) => label !== undefined);
  const say = { ...english, ...Object.fromEntries(given) } as CronLabels;
  const { minute, hour, dayOfMonth, month, weekday } = normal(schedule);

  const joined = (texts: readonly string[]) =>
    new Intl.ListFormat(locale, { type: "conjunction" }).format(texts);
  const timeOf = (hour: number, minute: number) =>
    formatTimeOfDay(minutesToTime(hour * 60 + minute), { locale, hourCycle });
  const figure = new Intl.NumberFormat(locale);
  /** Three or more in a row are said by the first and the last. */
  const ranged = (list: readonly number[], name: (n: number) => string) =>
    joined(
      rowsOf(list).flatMap((row) =>
        row.length > 2
          ? say.range(name(row[0] as number), name(row.at(-1) as number))
          : row.map(name),
      ),
    );

  const sayMinutes = () => {
    if (!minute) return say.everyMinute;
    const [first = 0] = minute;
    const last = minute.at(-1) as number;
    if (isRow(minute)) return say.minuteRange(first, last);
    const step = stepOf(minute);
    return step && first === 0 && last + step > 59
      ? say.everyMinutes(step, 60 % step === 0)
      : say.minutes(joined(minute.map((n) => figure.format(n))), minute);
  };

  let isEvery = true;
  const sayTimes = (): CronSentenceParts => {
    const only = minute?.length === 1 ? (minute[0] as number) : null;
    if (!hour) return { times: only === 0 ? say.everyHours(1) : sayMinutes() };
    const step = stepOf(hour);
    const [first = 0] = hour;
    const last = hour.at(-1) as number;
    // Of a few times people want to know which they are: "Every 8 hours" doesn't say.
    if (only === 0 && step && hour.length > 4 && first === 0 && last + step === 24) {
      return { times: say.everyHours(step) };
    }
    const isLong = only !== null && step === 1 && hour.length > 3;
    if (minute && !isLong && (minute.length * hour.length <= FEW || (only !== null && !step))) {
      isEvery = false;
      const times = hour.flatMap((h) => minute.map((m) => timeOf(h, m)));
      return { times: say.times(joined(times), times) };
    }
    if (only !== null && step) {
      return {
        times: say.everyHours(step),
        between: say.between(timeOf(first, only), timeOf(last, only)),
      };
    }
    const [from, to] = minute ? [minute[0] as number, minute.at(-1) as number] : [0, 59];
    const windows = rowsOf(hour).map((row) =>
      say.between(timeOf(row[0] as number, from), timeOf(row.at(-1) as number, to)),
    );
    const isOneRow = hour.length === 1 && minute && isRow(minute);
    return { times: isOneRow ? say.everyMinute : sayMinutes(), between: joined(windows) };
  };

  const sayDays = () => {
    const step = dayOfMonth && stepOf(dayOfMonth);
    const days =
      dayOfMonth &&
      (step && step > 1 && dayOfMonth[0] === 1 && (dayOfMonth.at(-1) as number) + step > 31
        ? say.everyDays(step)
        : say.days(
            ranged(dayOfMonth, (n) => figure.format(n)),
            dayOfMonth,
          ));
    const weekdays =
      weekday &&
      say.weekdays(
        ranged(
          weekday.map(weekOrder).sort((a, b) => a - b),
          (n) =>
            // 5 January 1970 was a Monday.
            formatDate(addDays("1970-01-05", n), { locale, parts: { weekday: "long" } }),
        ),
        weekday,
      );
    return days && weekdays ? say.either(days, weekdays) : (days ?? weekdays ?? undefined);
  };

  const pad = (n: number) => String(n).padStart(2, "0");
  // "1 January" is how people say one. A leap year, for the 29th of February.
  const dates =
    month && dayOfMonth && !weekday && month.length * dayOfMonth.length <= 4
      ? month.flatMap((m) => dayOfMonth.map((d) => `2028-${pad(m)}-${pad(d)}`))
      : [];
  const times = sayTimes();
  if (dates.length > 0 && dates.every(isPlainDate)) {
    const parts = { month: "long", day: "numeric" } as const;
    const list = joined(dates.map((date) => formatDate(date, { locale, parts })));
    return say.sentence({ ...times, days: say.dates(list) });
  }
  const days = sayDays() ?? (isEvery ? undefined : say.everyDay);
  const nameOf = (n: number) => formatDate(`2028-${pad(n)}`, { locale, parts: { month: "long" } });
  const months = month
    ? say.months(isRow(month) ? ranged(month, nameOf) : joined(month.map(nameOf)), month)
    : undefined;
  return say.sentence({ ...times, days, months });
}

export interface NextCronRunsOptions {
  /** The runs after this moment. */
  from: InstantLike;
  /** The zone the scheduler counts in, which is often UTC and not the reader's. */
  timeZone: TimeZoneId;
  /** How many. Default 5. */
  count?: number | undefined;
}

/** A run at a time that a day on which the clocks change has not at all, once or twice. */
function momentsOn(wall: string, zone: TimeZoneId, isEveryHour: boolean): number[] {
  const first = toInstant(wall, zone);
  if (toWallTime(first, zone) !== wall) {
    const change = nextClockChange(toInstant(wall, zone, { pick: "earlier" }), zone);
    return [Date.parse(change?.at ?? first)];
  }
  // What runs each hour runs in both of the two hours, or there would be a gap of one.
  return isEveryHour
    ? [Date.parse(first), Date.parse(toInstant(wall, zone, { pick: "later" }))]
    : [Date.parse(first)];
}

/**
 * The next runs as ISO texts in UTC. A run in the hour that is left out when clocks go forward comes
 * right after it, and one in the hour that comes twice in autumn comes once, unless it runs every
 * hour. Schedulers differ in this, so check yours. Empty for a schedule that never comes, such as
 * 30 February.
 */
export function nextCronRuns(schedule: CronSchedule, options: NextCronRunsOptions): string[] {
  const { from, timeZone, count = 5 } = options;
  const { minute, hour, dayOfMonth, month, weekday } = normal(schedule);
  const minutes = minute ?? steps(0, 59);
  const hours = hour ?? steps(0, 23);
  const after = epochOf(from);
  const found: number[] = [];

  const isOn = (date: string) => {
    if (!dayOfMonth && !weekday) return true;
    const isDay = dayOfMonth?.includes(Number(date.slice(8))) ?? false;
    return isDay || (weekday?.includes(new Date(`${date}T00:00Z`).getUTCDay()) ?? false);
  };

  let date = toWallTime(after, timeZone).slice(0, 10);
  // 29 February is eight years away in 2096. Longer than that is never.
  let end = addYears(date, 8);
  while (found.length < count && date <= end) {
    const isMonth = !month || month.includes(Number(date.slice(5, 7)));
    if (isMonth && isOn(date)) {
      const bounds = dayBounds(date, timeZone);
      const start = Date.parse(bounds.start);
      // Two days a year are slow, and all others only add up minutes.
      const isPlain =
        timeZoneOffset(bounds.start, timeZone) === timeZoneOffset(bounds.end, timeZone);
      const runs: number[] = [];
      for (const h of hours) {
        for (const m of minutes) {
          if (isPlain) runs.push(start + (h * 60 + m) * 60_000);
          else runs.push(...momentsOn(`${date}T${minutesToTime(h * 60 + m)}`, timeZone, !hour));
        }
      }
      for (const run of runs.sort((a, b) => a - b)) {
        if (run <= after || run === found.at(-1) || found.length >= count) continue;
        found.push(run);
        end = addYears(date, 8);
      }
    }
    const next = isMonth ? addDays(date, 1) : `${addMonths(monthOf(date), 1)}-01`;
    // The last day there is.
    if (next <= date) break;
    date = next;
  }
  return found.map((ms) => new Date(ms).toISOString());
}
