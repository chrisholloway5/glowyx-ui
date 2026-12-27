import { parseTypedTime } from "./date-format.js";
import { addDays } from "./date-utils.js";
import { parseDuration } from "./duration-format.js";
import { timeZoneOffset, toInstant, toWallTime } from "./time-zone.js";

/*
 * What a Live Time Window writes for two moments, and what it reads when somebody types a length of time
 * or two times of day.
 */

/** The words of another language that may stand beside the numbers. */
export interface TypedWords {
  /** Words that may begin a length, in small letters. */
  lastWords: readonly string[];
  /** Words that may stand between two times. */
  toWords: readonly string[];
  /** Words that may begin two times. */
  fromWords: readonly string[];
}

/** "90 min" or "Stunde", with the word "last" before it or without. In seconds, or nothing. */
export function readLength(text: string, labels: TypedWords, locale?: Intl.LocalesArgument) {
  const [first = "", ...rest] = text.split(/\s+/);
  const length = labels.lastWords.includes(first) ? rest.join(" ") : text;
  if (!length) return undefined;
  const read = (typed: string) => parseDuration(typed, { units: ["hour", "minute"], locale }).value;
  // "last hour" is one hour.
  const seconds = read(length) ?? (length === text ? undefined : read(`1 ${length}`));
  return seconds === undefined || seconds <= 0 ? undefined : Math.round(seconds);
}

/** "14:00 to 14:30": today in the zone, or yesterday where that would lie ahead. */
export function readTimes(
  text: string,
  labels: TypedWords,
  now: number,
  zone: string,
  locale?: Intl.LocalesArgument,
) {
  const between = new RegExp(`\\s*[-–—]\\s*|\\s+(?:${labels.toWords.join("|")})\\s+`);
  const [first = "", ...rest] = text.split(/\s+/);
  const times = (labels.fromWords.includes(first) ? rest.join(" ") : text).split(between);
  if (times.length !== 2) return undefined;
  const [start, end] = times.map(
    (time) => parseTypedTime(time, { locale: locale as string | undefined }).value,
  );
  if (start === undefined || end === undefined) return undefined;
  let day = toWallTime(now, zone).slice(0, 10);
  const at = (date: string, time: string) => Date.parse(toInstant(`${date}T${time}`, zone));
  // Over midnight, the end is on the next day.
  const after = () => (end <= start ? addDays(day, 1) : day);
  if (at(day, start) > now) day = addDays(day, -1);
  const ends = [at(day, start), at(after(), end)] as const;
  // In the night of the change to summer time 2:30 is what is 3:30 then, and comes after 3:00.
  return { from: Math.min(...ends), to: Math.max(...ends) };
}

export interface MomentOptions {
  from: number;
  to: number;
  /** The time it is, or `null` while nobody knows it. */
  now: number | null;
  zone: string;
  locale: Intl.LocalesArgument;
}

/** How both ends are written: in few words, and with the name of the zone. */
export interface MomentFormat {
  short: Intl.DateTimeFormat;
  whole: Intl.DateTimeFormat;
  /** Whether the clocks change between the two. Then 2:30 may be an hour after 2:30. */
  changes: boolean;
}

export function momentFormat({ from, to, now, zone, locale }: MomentOptions): MomentFormat {
  const year = (moment: number) => toWallTime(moment, zone).slice(0, 4);
  const options: Intl.DateTimeFormatOptions = {
    timeZone: zone,
    year: now !== null && year(from) !== year(now) ? "numeric" : undefined,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: to - from < 120_000 ? "2-digit" : undefined,
  };
  return {
    short: new Intl.DateTimeFormat(locale, options),
    whole: new Intl.DateTimeFormat(locale, { ...options, timeZoneName: "short" }),
    changes: timeZoneOffset(from, zone) !== timeZoneOffset(to, zone),
  };
}

export function writeWindow({ short, whole, changes }: MomentFormat, from: number, to: number) {
  return changes ? `${whole.format(from)} – ${whole.format(to)}` : short.formatRange(from, to);
}
