import { type HourCycle, normalizeDigits, parseTypedTime } from "./date-format.js";
import { minutesToTime, type PlainTime, parseTime, timeToMinutes } from "./date-utils.js";

/** What a field for two times has to know beside each of them. Free of React. */

/** Both ends: "09:00" and "17:30", or with seconds. */
export interface WholeTimes {
  start: PlainTime;
  end: PlainTime;
}

const DAY = 1440;

const secondsOf = (time: PlainTime) => timeToMinutes(time) * 60 + (parseTime(time)?.seconds ?? 0);

/**
 * How many seconds lie between two times on a clock. An end that isn't after the start is on the next
 * day, so equal times are 24 hours. Without `allowOvernight` there is no such length: `null`.
 */
export function timeRangeLength(
  { start, end }: WholeTimes,
  allowOvernight: boolean,
): { seconds: number; isNextDay: boolean } | null {
  const seconds = secondsOf(end) - secondsOf(start);
  if (seconds > 0) return { seconds, isNextDay: false };
  return allowOvernight ? { seconds: seconds + DAY * 60, isNextDay: true } : null;
}

export interface TimeRangeLimits {
  allowOvernight: boolean;
  /** The first time allowed. After `max`, the night is between them. */
  min?: PlainTime | null | undefined;
  /** The last end allowed. */
  max?: PlainTime | null | undefined;
  /** In minutes. */
  maxDuration?: number | undefined;
}

/** The last end there can be after `start`, or `undefined` when all the times round the clock can be. */
export function lastEnd(start: PlainTime, limits: TimeRangeLimits): PlainTime | undefined {
  const { allowOvernight, max, maxDuration } = limits;
  const from = timeToMinutes(start);
  const whole = allowOvernight ? DAY : DAY - 1 - from;
  const untilMax = max ? timeToMinutes(max) - from : whole;
  const minutes = Math.min(
    whole,
    untilMax < 0 && allowOvernight ? untilMax + DAY : untilMax,
    maxDuration ?? whole,
  );
  return minutes >= DAY ? undefined : minutesToTime(from + minutes);
}

function isWithin(time: PlainTime, { min, max }: TimeRangeLimits): boolean {
  const [at, first, last] = [time, min || "00:00", max || "23:59:59"].map(secondsOf) as [
    number,
    number,
    number,
  ];
  return first > last ? at >= first || at <= last : at >= first && at <= last;
}

/** The end that keeps the length of `range` when it begins at `start`, or `null` when there is none. */
export function movedEnd(
  range: WholeTimes,
  start: PlainTime,
  limits: TimeRangeLimits,
): PlainTime | null {
  const length = timeRangeLength(range, limits.allowOvernight);
  if (!length) return null;
  const at = secondsOf(start) + length.seconds;
  if (at >= DAY * 60 && !limits.allowOvernight) return null;
  const seconds = at % 60;
  const end = minutesToTime(Math.floor(at / 60));
  const next = range.end.length > 5 ? `${end}:${String(seconds).padStart(2, "0")}` : end;
  // Where the start is wrong already, the end may go along.
  return isWithin(start, limits) && !isWithin(next, limits) ? null : next;
}

/** The time before noon and the one after it that a clock to 12 shows alike. */
function bothHalves(time: PlainTime): [am: PlainTime, pm: PlainTime] {
  const minutes = timeToMinutes(time) % (DAY / 2);
  const rest = time.slice(5);
  return [minutesToTime(minutes) + rest, minutesToTime(minutes + DAY / 2) + rest];
}

/**
 * The start that somebody means who says neither AM nor PM: the last one before the end when that is
 * known, else one between 7 in the morning and 6 in the evening.
 */
export function guessStart(time: PlainTime, end: PlainTime | null): PlainTime {
  const [am, pm] = bothHalves(time);
  if (end) return pm < end ? pm : am;
  return am >= "07" ? am : pm;
}

/** The end that somebody means who says neither AM nor PM: the first one after the start. */
export function guessEnd(time: PlainTime, start: PlainTime): PlainTime {
  const [am, pm] = bothHalves(time);
  return pm > start && am <= start ? pm : am;
}

export interface ReadTimeRangeOptions {
  locale: Intl.LocalesArgument;
  hourCycle: HourCycle;
  /** Writes the seconds too. */
  seconds?: boolean | undefined;
}

// Dashes, tildes, arrows, a tab or a new line between two cells, and a short word between spaces:
// "to", "bis", "til", "à". What isn't one gives halves that are no times.
const between = /\s*(?:[-‐-―~〜～→\t\n]|\.{2,3}|…|\s\p{L}{1,5}\s)\s*/gu;

/**
 * Reads two times out of one text, as they are copied from a mail or a rota: "9:00-17:30",
 * "from 9 to 5", "9 – 5 pm". `null` when it holds no two of them.
 */
export function readTimeRange(text: string, options: ReadTimeRangeOptions): WholeTimes | null {
  const { locale, hourCycle, seconds } = options;
  const typed = normalizeDigits(text.trim()).replace(/^\p{L}{2,8}\s+(?=\d)/u, "");
  if (typed.length > 60) return null;
  const read = (part: string) => {
    const { value, halfMissing } = parseTypedTime(part, { locale, hourCycle }) as {
      value?: string | undefined;
      halfMissing?: true | undefined;
    };
    if (!value) return null;
    return { value: seconds ? `${value}:00`.slice(0, 8) : value.slice(0, 5), halfMissing };
  };
  for (const { 0: cut, index } of typed.matchAll(between)) {
    const first = read(typed.slice(0, index));
    const second = read(typed.slice(index + cut.length));
    if (!first || !second) continue;
    const start = first.halfMissing
      ? guessStart(first.value, second.halfMissing ? null : second.value)
      : first.value;
    return { start, end: second.halfMissing ? guessEnd(second.value, start) : second.value };
  }
  return null;
}
