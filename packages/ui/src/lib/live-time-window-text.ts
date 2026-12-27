import { parseTypedTime } from "./date-format.js";
import { addDays } from "./date-utils.js";
import { parseDuration } from "./duration-format.js";
import { toInstant, toWallTime } from "./time-zone.js";

/*
 * Reads what somebody types into a Live Time Window: a length of time, or two times of day.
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
  return { from: at(day, start), to: at(after(), end) };
}
