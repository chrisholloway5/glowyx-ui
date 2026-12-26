/** A time as data holds it: ISO 8601 text, milliseconds since 1970, or a `Date`. */
export type TimeValue = string | number | Date;

export type TimeUnit =
  "millisecond" | "second" | "minute" | "hour" | "day" | "week" | "month" | "quarter" | "year";

export interface TimeTicks {
  /** In milliseconds since 1970, from early to late, all inside the ends that were asked for. */
  ticks: number[];
  /** What the ticks count, for `timeTickTexts`. */
  unit: TimeUnit;
}

export interface TimeTickText {
  text: string;
  /** The day or the year the tick is in, only at the first tick and where it changes. */
  major?: string | undefined;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** The last millisecond a `Date` can hold, and the first when negative. */
const END = 8.64e15;

const isTime = (time: number) => Math.abs(time) <= END;

/** The start of a day of the calendar in UTC. Unlike `Date.UTC` it takes the years 0 to 99 for what they are. */
const utcDay = (year: number, month: number, day = 1) =>
  new Date(0).setUTCFullYear(year, month, day);

const formatters = new Map<string, Intl.DateTimeFormat>();

/** One formatter for each language, zone and form: building one for each text is what makes time axes slow. */
function formatter(
  locale: Intl.LocalesArgument,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}|${timeZone}|${Object.entries(options)}`;
  let found = formatters.get(key);
  if (!found) {
    // A server may meet every language and zone there is.
    if (formatters.size >= 200) formatters.clear();
    // Months of another calendar don't begin where the ticks stand.
    const form = { ...options, timeZone, calendar: "gregory" };
    found = new Intl.DateTimeFormat(locale, form);
    // "06:00" beside "12:00" where the day has 24 hours. Left to themselves, engines write "6:00" in some forms only.
    if (form.hour && !form.hourCycle && found.resolvedOptions().hourCycle === "h23") {
      found = new Intl.DateTimeFormat(locale, { ...form, hour: "2-digit" });
    }
    formatters.set(key, found);
  }
  return found;
}

/**
 * How far a zone's clock is ahead of UTC over a stretch of six days: before a change, and from it on. No zone has
 * changed its clock twice within that.
 */
interface Stretch {
  before: number;
  change: number;
  after: number;
}

const STRETCH = 6 * DAY;
const zones = new Map<string, Map<number, Stretch>>();

/** What Intl says about one moment. Slow, so `stretchAt` asks for the ends of a stretch only. */
function askOffset(time: number, timeZone: string): number {
  const text = formatter("en-US", timeZone, {
    hourCycle: "h23",
    era: "narrow",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).format(time);
  const [month, day, year, hour, minute, second] = (text.match(/\d+/g) ?? []).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const wall =
    utcDay(text.includes("B") ? 1 - year : year, month - 1, day) +
    hour * HOUR +
    minute * MINUTE +
    second * SECOND;
  return wall - Math.floor(time / SECOND) * SECOND;
}

function stretchAt(time: number, timeZone: string): Stretch {
  let stretches = zones.get(timeZone);
  if (!stretches || stretches.size > 20_000) {
    stretches = new Map();
    zones.set(timeZone, stretches);
  }
  const index = Math.floor(time / STRETCH);
  let stretch = stretches.get(index);
  if (!stretch) {
    let low = Math.max(-END, index * STRETCH);
    let high = Math.min(END, (index + 1) * STRETCH);
    const before = stretches.get(index - 1)?.after ?? askOffset(low, timeZone);
    const after = stretches.get(index + 1)?.before ?? askOffset(high, timeZone);
    if (before !== after) {
      while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (askOffset(middle, timeZone) === before) low = middle;
        else high = middle;
      }
    }
    stretch = { before, change: before === after ? Number.POSITIVE_INFINITY : high, after };
    stretches.set(index, stretch);
  }
  return stretch;
}

/** How many milliseconds the zone's clock is ahead of UTC. */
function offsetAt(time: number, timeZone: string): number {
  if (timeZone === "UTC") return 0;
  const inside = Math.min(END, Math.max(-END, time));
  const { before, change, after } = stretchAt(inside, timeZone);
  return inside < change ? before : after;
}

/** The first moment after `time` at which the zone changes its clock, or Infinity when that is after `to`. */
function nextChange(time: number, to: number, timeZone: string): number {
  if (timeZone !== "UTC") {
    for (let start = time; start <= to; start = (Math.floor(start / STRETCH) + 1) * STRETCH) {
      const { change } = stretchAt(start, timeZone);
      if (change > time && change <= to) return change;
    }
  }
  return Number.POSITIVE_INFINITY;
}

/** What the zone's clock and calendar show at `time`, as if it were UTC. */
const wallOf = (time: number, timeZone: string) => time + offsetAt(time, timeZone);

/** The offsets on both sides of any change of the clock that is near. */
const offsetsAround = (time: number, timeZone: string) =>
  [offsetAt(time - DAY, timeZone), offsetAt(time + DAY, timeZone)] as const;

/** When the zone's clock shows `wall`: the first time if it does so twice, and as much later as it skips if never. */
function whenShown(wall: number, timeZone: string): number {
  const [before, after] = offsetsAround(wall, timeZone);
  const first = wall - before;
  if (before === after || offsetAt(first, timeZone) === before) return first;
  const second = wall - after;
  return offsetAt(second, timeZone) === after ? second : first;
}

const ISO =
  /^([+-]\d{6}|\d{4})(?:-(\d\d)(?:-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:[.,](\d+))?)?(?:(Z)|([+-])(\d\d)(?::?(\d\d))?)?)?)?)?$/i;

/**
 * A time in milliseconds since 1970, or null for what isn't one. Text is ISO 8601, with a space for the "T" if you like:
 * "2026", "2026-03", "2026-03-01", "2026-03-01T14:00", "2026-03-01 14:00:00+01". Without an offset it is what the
 * calendar and the clock of `timeZone` show, never those of the machine. Any other text gives null, not a guess that
 * differs by browser.
 */
export function readTime(value: TimeValue | null | undefined, timeZone = "UTC"): number | null {
  if (typeof value !== "string") {
    const time = value instanceof Date ? value.getTime() : value;
    return typeof time === "number" && isTime(time) ? time : null;
  }
  const match = ISO.exec(value);
  if (!match) return null;
  const part = (index: number) => Number(match[index] ?? 0);
  const month = Number(match[2] ?? 1) - 1;
  const day = Number(match[3] ?? 1);
  if (month < 0 || month > 11 || day < 1) return null;
  const start = utcDay(part(1), month, day);
  // A Date ends in the year 275760. And 30 February would become 2 March.
  if (Number.isNaN(start) || (day > 28 && new Date(start).getUTCDate() !== day)) return null;

  const clock =
    part(4) * HOUR +
    part(5) * MINUTE +
    part(6) * SECOND +
    Number((match[7] ?? "").padEnd(3, "0").slice(0, 3));
  // 24:00 is the end of the day.
  if (part(5) > 59 || part(6) > 59 || part(10) > 23 || part(11) > 59 || clock > DAY) return null;

  const wall = start + clock;
  const offset = (part(10) * HOUR + part(11) * MINUTE) * (match[9] === "-" ? -1 : 1);
  const time = match[8] || match[9] ? wall - offset : whenShown(wall, timeZone);
  return isTime(time) ? time : null;
}

/** The steps of an axis: how many of a unit, and about how long that is. Longer ones are 1, 2 or 5 × 10ⁿ years. */
const STEPS: readonly (readonly [unit: TimeUnit, every: number, length: number])[] = [
  ...[1, 2, 5, 10, 20, 50, 100, 200, 500].map((n) => ["millisecond", n, n] as const),
  ...[1, 2, 5, 15, 30].map((n) => ["second", n, n * SECOND] as const),
  ...[1, 2, 5, 15, 30].map((n) => ["minute", n, n * MINUTE] as const),
  ...[1, 3, 6, 12].map((n) => ["hour", n, n * HOUR] as const),
  ...[1, 2].map((n) => ["day", n, n * DAY] as const),
  ...[1, 2].map((n) => ["week", n, n * 7 * DAY] as const),
  ["month", 1, 30.44 * DAY],
  ...[1, 2].map((n) => ["quarter", n, n * 91.31 * DAY] as const),
  ...[1, 2, 5, 10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5].map(
    (n) => ["year", n, n * 365.25 * DAY] as const,
  ),
];

/** Every time from `from` to `to` that stands on a whole step of the zone's clock or calendar. */
function stepsBetween(
  from: number,
  to: number,
  [unit, every, length]: (typeof STEPS)[number],
  timeZone: string,
): number[] {
  const ticks: number[] = [];
  const add = (time: number) => {
    // Two days can begin at one moment, where a zone skipped a day.
    if (time >= from && time <= to && time !== ticks[ticks.length - 1]) ticks.push(time);
  };

  if (length < DAY) {
    let last = Number.NaN;
    let start = from;
    while (start <= to) {
      const offset = offsetAt(start, timeZone);
      const change = nextChange(start, to, timeZone);
      let wall = Math.ceil((start + offset) / length) * length;
      for (; wall - offset < change && wall - offset <= to; wall += length) {
        // An hour that occurs twice has two ticks. For longer steps the second would be a step too many.
        if (wall !== last || length <= HOUR) add(wall - offset);
        last = wall;
      }
      start = change;
    }
    return ticks;
  }

  const first = wallOf(from, timeZone);
  const last = wallOf(to, timeZone);
  if (unit === "day" || unit === "week") {
    // Day 0 was a Thursday, day 4 the Monday after it.
    const [step, anchor] = unit === "week" ? [every * 7, 4] : [every, 0];
    let day = Math.floor((first / DAY - anchor) / step) * step + anchor;
    for (; day * DAY <= last; day += step) add(whenShown(day * DAY, timeZone));
    return ticks;
  }

  const step = every * (unit === "year" ? 12 : unit === "quarter" ? 3 : 1);
  const date = new Date(first);
  let month = Math.floor((date.getUTCFullYear() * 12 + date.getUTCMonth()) / step) * step;
  for (let wall = utcDay(0, month); !(wall > last); wall = utcDay(0, month)) {
    // Before the first year a Date can hold there is no time to add.
    if (Number.isNaN(wall) && month > 0) break;
    add(whenShown(wall, timeZone));
    month += step;
  }
  return ticks;
}

/**
 * About `count` round times between two others: whole minutes, midnights, Mondays, first days of a month, all on the
 * clock and calendar of `timeZone`. From a `count` of 3 on never more than twice as many and one, and at least two if there is room for two.
 * None are finer than `finest`: give it the unit of the rows, or three days get ticks at noon.
 */
export function timeTicks(
  from: number,
  to: number,
  count: number,
  timeZone = "UTC",
  finest: TimeUnit = "millisecond",
): TimeTicks {
  if (Number.isNaN(from) || Number.isNaN(to)) return { ticks: [], unit: "day" };
  const start = Math.max(-END, Math.min(from, to));
  const end = Math.min(END, Math.max(from, to));
  if (!(start < end)) return { ticks: [start], unit: timeUnit([start], timeZone) };

  const wanted = Math.min(100, Math.max(1, count || 1));
  const length = (end - start) / wanted;
  // The step nearest to the length by its ratio, so that neither too many nor too few is likelier.
  const least = STEPS.findIndex((step) => step[0] === finest);
  let index = STEPS.findIndex((step) => step[2] >= length);
  if (index < 0) index = STEPS.length - 1;
  const lengthOf = (at: number) => STEPS[at]?.[2] ?? 0;
  if (length / lengthOf(index - 1) < lengthOf(index) / length) index--;
  index = Math.max(least, index);

  let ticks: number[] = [];
  for (; index >= least; index--) {
    ticks = stepsBetween(start, end, STEPS[index] as (typeof STEPS)[number], timeZone);
    if (ticks.length >= Math.min(2, wanted)) break;
  }
  return { ticks, unit: STEPS[Math.max(least, index)]?.[0] ?? finest };
}

const YEAR = { year: "numeric" } as const;
const MONTH = { ...YEAR, month: "long" } as const;
// A short month, because with a long one the word between date and time differs from one engine to the next.
const DATE = { ...YEAR, month: "short", day: "numeric" } as const;
const CLOCK = { hour: "numeric", minute: "2-digit" } as const;
const EXACT = { ...CLOCK, second: "2-digit" } as const;
const FRACTION = { ...EXACT, fractionalSecondDigits: 3 } as const;
const DAY_OF_MONTH = { month: "short", day: "numeric" } as const;

const tickForms: Record<TimeUnit, Intl.DateTimeFormatOptions> = {
  millisecond: FRACTION,
  second: EXACT,
  minute: CLOCK,
  hour: CLOCK,
  day: DAY_OF_MONTH,
  week: DAY_OF_MONTH,
  month: { month: "short" },
  quarter: { month: "short" },
  year: YEAR,
};

/** Whether a unit is written with the time of day. */
const hasClock = (unit: TimeUnit) => "hour" in tickForms[unit];

/** Some engines write thin spaces where others write plain ones, and then the server's page isn't the browser's. */
const plainSpaces = (text: string) => text.replace(/[\u2009\u202f]/g, " ");

/** The year of the zone's calendar, 0 for 1 BC. */
const yearOf = (time: number, timeZone: string) =>
  new Date(wallOf(time, timeZone)).getUTCFullYear();

function write(
  time: number,
  form: Intl.DateTimeFormatOptions,
  locale: Intl.LocalesArgument,
  timeZone: string,
): string {
  const options =
    form.year && yearOf(time, timeZone) < 1 ? ({ ...form, era: "short" } as const) : form;
  return plainSpaces(formatter(locale, timeZone, options).format(time));
}

/**
 * The short texts of an axis, for the `ticks` and `unit` that `timeTicks` gave. Under the first tick of each day (or of
 * each year, for ticks a day or more apart) stands that day (or year) as `major`: "14:00" over "9 Dec".
 */
export function timeTickTexts(
  ticks: readonly number[],
  unit: TimeUnit,
  locale: Intl.LocalesArgument,
  timeZone = "UTC",
): TimeTickText[] {
  const clock = hasClock(unit);
  let last: number | undefined;
  return ticks.map((tick) => {
    const text = write(tick, tickForms[unit], locale, timeZone);
    if (unit === "year") return { text };
    const larger = clock ? Math.floor(wallOf(tick, timeZone) / DAY) : yearOf(tick, timeZone);
    if (larger === last) return { text };
    last = larger;
    return { text, major: write(tick, clock ? DAY_OF_MONTH : YEAR, locale, timeZone) };
  });
}

/**
 * A time in full, for a tooltip, a slider or a table, down to `unit`: "9 Dec 2026, 14:05" for "hour" and "minute",
 * "December 2026" for "month". A week or a quarter is written as the days or months from `value` on. The offset from UTC
 * is added to an hour that occurs twice. Empty for what is no time.
 *
 * `unit` is what the rows are apart, as `timeUnit` finds it, not the unit of the ticks: under ticks that are months apart,
 * days would all read alike.
 */
export function formatTime(
  value: number,
  unit: TimeUnit,
  locale: Intl.LocalesArgument,
  timeZone = "UTC",
): string {
  if (!isTime(value)) return "";
  const form =
    unit === "year"
      ? YEAR
      : unit === "month" || unit === "quarter"
        ? MONTH
        : hasClock(unit)
          ? { ...DATE, ...tickForms[unit] }
          : DATE;
  if (unit === "week" || unit === "quarter") {
    const wall = wallOf(value, timeZone);
    const date = new Date(wall);
    const end =
      unit === "week" ? wall + 6 * DAY : utcDay(date.getUTCFullYear(), date.getUTCMonth() + 2);
    const last = whenShown(end, timeZone);
    if (!isTime(last)) return write(value, form, locale, timeZone);
    return plainSpaces(formatter(locale, timeZone, form).formatRange(value, last));
  }
  if (hasClock(unit)) {
    const wall = wallOf(value, timeZone);
    const shown = offsetsAround(value, timeZone).map((offset) => wall - offset);
    if (shown.some((time) => time !== value && wallOf(time, timeZone) === wall)) {
      return write(value, { ...form, timeZoneName: "shortOffset" }, locale, timeZone);
    }
  }
  return write(value, form, locale, timeZone);
}

/**
 * How exactly `formatTime` has to write these times to tell them apart: "day" when all begin a day in the zone, "month"
 * or "year" when at least three all begin one, else "hour", "minute", "second" or, for two in one second, "millisecond".
 */
export function timeUnit(times: readonly (number | null)[], timeZone = "UTC"): TimeUnit {
  let days = true;
  let hours = true;
  let minutes = true;
  let months = true;
  let years = true;
  const starts = new Set<number>();
  for (const time of times) {
    if (time === null || !isTime(time)) continue;
    const wall = wallOf(time, timeZone);
    // Where the clocks skip midnight, a day begins at one o'clock. Where they show it twice, at the first.
    days &&= whenShown(Math.floor(wall / DAY) * DAY, timeZone) === time;
    hours &&= wall % HOUR === 0;
    minutes &&= wall % MINUTE === 0;
    if (days) {
      const date = new Date(wall);
      months &&= date.getUTCDate() === 1;
      years &&= months && date.getUTCMonth() === 0;
      if (months && starts.size < 3) starts.add(wall);
    }
  }
  if (!days && !minutes) {
    const seconds = new Map<number, number>();
    for (const time of times) {
      if (time === null || !isTime(time)) continue;
      const second = Math.floor(time / SECOND);
      if ((seconds.get(second) ?? time) !== time) return "millisecond";
      seconds.set(second, time);
    }
    return "second";
  }
  if (!days) return hours ? "hour" : "minute";
  if (starts.size < 3 || !months) return "day";
  return years ? "year" : "month";
}
