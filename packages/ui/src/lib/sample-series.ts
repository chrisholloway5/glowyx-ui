import {
  addDays,
  addMonths,
  daysBetween,
  minutesToTime,
  type PlainDate,
  startOfWeek,
  timeToMinutes,
} from "./date-utils.js";
import { hash, seedOf } from "./seeded-random.js";

/**
 * Invented figures for the data files of templates and for the docs. They come from a seed, so the
 * server, the browser and next year's screenshots show the same ones. An app that brings its own
 * figures drops this file together with the data file. The figures stand for nothing: don't present
 * one as what is usual in a trade, or as a goal.
 */

/**
 * The moment at which all samples end, a Thursday in the middle of a month. It is the same day from
 * Hawaii to New Zealand. Templates take it as `now` in place of the clock, which would make "2 hours
 * ago" differ between server and browser.
 */
export const sampleNow = "2026-06-18T10:30:00Z";

export type SampleStep = "minute" | "hour" | "day" | "week" | "month";

/** One step of a series. */
export interface SampleRow {
  /**
   * When the step begins: "2026-06-18" for days, weeks and months, "2026-06-18T10:00" for hours and
   * minutes, with a "Z" at its end when the series started from a moment.
   */
  at: string;
  value: number;
}

/** Something that happened: an outage, a sale, a cold week. */
export interface SampleEvent {
  /** A day or a time. It begins in the step that holds it. */
  at: string;
  /** What the figures are multiplied by: 0 for a day without power, 2.4 for a sale. */
  factor: number;
  /** For how many steps. */
  for: number;
}

/** One number for each day of the week, Sunday first. */
type SevenDays = readonly [number, number, number, number, number, number, number];

export interface SampleSeriesOptions {
  /** A whole number or a name. Another one gives other noise. */
  seed: number | string;
  /**
   * The first step: "2026-06-18", "2026-06-18T10:00", or a moment in UTC with a "Z". Without the "Z"
   * the times belong to no zone, and each day has 24 hours.
   */
  from: string;
  /** How many rows. */
  count: number;
  step: SampleStep;
  /** The usual figure of one step, before all that follows. */
  level: number;
  /** How much the figures grow from the first row to the last: 0.2 is a fifth. Default 0. */
  trend?: number | undefined;
  /** What each day of the week is multiplied by, Sunday first. Weeks and months hold them all and ignore it. */
  weekday?: SevenDays | undefined;
  /** What each of the 24 hours is multiplied by. For steps of an hour or a minute. */
  hours?: readonly number[] | undefined;
  /** How far chance moves a figure at most, up or down: 0.1 is a tenth. Default 0. */
  noise?: number | undefined;
  events?: readonly SampleEvent[] | undefined;
  /** How many digits stay after the point. -2 rounds to hundreds. Default 0. */
  round?: number | undefined;
}

const DAY = 1440;
/** Steps of a fixed length. Months have none. */
const minutesIn = { minute: 1, hour: 60, day: DAY, week: 7 * DAY } as const;

/** A day and the minutes since its midnight. Plain arithmetic: no clock is ever changed here. */
interface Place {
  day: PlainDate;
  minutes: number;
  isMoment: boolean;
}

function readPlace(text: string): Place {
  const found = /^([\d-]+)(?:T(\d\d:\d\d)(?::\d\d(?:\.\d+)?)?(Z)?)?$/.exec(text);
  if (!found) {
    throw new RangeError(
      `${JSON.stringify(text)} is not a time such as "2026-06-18", "2026-06-18T10:00" or "2026-06-18T10:00Z"`,
    );
  }
  const [, day = "", time, zone] = found;
  // Adding nothing checks that there is such a day.
  return {
    day: addDays(day, 0),
    minutes: time ? timeToMinutes(time) : 0,
    isMoment: Boolean(zone),
  };
}

/** The step, counted from the first, that holds a time. Below 0 when it is earlier. */
function stepOf(time: Place, from: Place, step: SampleStep): number {
  if (step !== "month") {
    // Days and weeks begin at midnight, whatever time the series was given.
    const start = minutesIn[step] < DAY ? from.minutes : 0;
    const minutes = daysBetween(from.day, time.day) * DAY + time.minutes - start;
    return Math.floor(minutes / minutesIn[step]);
  }
  const monthsOf = (day: PlainDate) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));
  const months = monthsOf(time.day) - monthsOf(from.day);
  return addMonths(from.day, months) > time.day ? months - 1 : months;
}

/** `digits` after the point, or that many zeros before it when below 0. Never minus zero. */
function roundTo(value: number, digits: number): number {
  if (digits >= 0) return Number(value.toFixed(digits)) + 0;
  const unit = Number(`1e${-digits}`);
  return Math.round(value / unit) * unit + 0;
}

/** The rows of one figure over time. */
export function makeSeries(options: SampleSeriesOptions): SampleRow[] {
  const {
    count,
    step,
    level,
    trend = 0,
    weekday,
    hours,
    noise = 0,
    events = [],
    round = 0,
  } = options;
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`A series has 0, 1, 2 or more rows, not ${count}`);
  }
  const seed = typeof options.seed === "string" ? seedOf(options.seed) : options.seed;
  const from = readPlace(options.from);
  const spans = events.map((event) => {
    const first = stepOf(readPlace(event.at), from, step);
    return { first, end: first + event.for, factor: event.factor };
  });

  return Array.from({ length: count }, (_, i) => {
    let at: string;
    let hour: number | undefined;
    if (step === "month") {
      at = addMonths(from.day, i);
    } else if (step === "week" || step === "day") {
      at = addDays(from.day, step === "week" ? i * 7 : i);
    } else {
      const minutes = from.minutes + i * minutesIn[step];
      const time = minutes % DAY;
      hour = Math.floor(time / 60);
      at = `${addDays(from.day, Math.floor(minutes / DAY))}T${minutesToTime(time)}${from.isMoment ? "Z" : ""}`;
    }

    let value = level * (1 + (count > 1 ? (trend * i) / (count - 1) : 0));
    if (weekday && step !== "week" && step !== "month") {
      const day = at.slice(0, 10);
      value *= weekday[daysBetween(startOfWeek(day, 0), day)] ?? 1;
    }
    if (hour !== undefined) value *= hours?.[hour] ?? 1;
    // Two numbers together are mostly near the middle, as real figures are. They hang on the row
    // alone, so an event leaves the rows around it as they were.
    value *= 1 + noise * (hash(i, 2 * seed) + hash(i, 2 * seed + 1) - 1);
    for (const { first, end, factor } of spans) if (i >= first && i < end) value *= factor;
    return { at, value: roundTo(value, round) };
  });
}

type Joined<Name extends string> = { at: string } & Record<Name, number>;

/**
 * Puts series side by side, each under its name, and adds what `derive` works out from a row. Totals
 * come from there, so that they are the sum of what is shown: `makeRows({ shop, web }, (row) => ({
 * all: row.shop + row.web }))`. The series must have the same steps.
 */
export function makeRows<Name extends string, Derived extends object = object>(
  series: Readonly<Record<Name, readonly SampleRow[]>>,
  derive?: (row: Joined<Name>, index: number) => Derived,
): (Joined<Name> & Derived)[] {
  const names = Object.keys(series) as Name[];
  const first = names[0] ? series[names[0]] : [];
  for (const name of names) {
    const other = series[name];
    if (other.length !== first.length || other.some(({ at }, i) => at !== first[i]?.at)) {
      throw new RangeError(`${JSON.stringify(name)} has other steps than the first series`);
    }
  }
  return first.map(({ at }, i) => {
    const values = names.map((name) => [name, series[name][i]?.value]);
    const row = { at, ...Object.fromEntries(values) } as Joined<Name>;
    return { ...row, ...derive?.(row, i) } as Joined<Name> & Derived;
  });
}
