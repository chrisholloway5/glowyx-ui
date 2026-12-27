import {
  addDays,
  availableSpans,
  daysBetween,
  epochOf,
  type HoursOverride,
  type PlainDate,
  timeToMinutes,
  toWallTime,
  useStableCallback,
  type Weekday,
  type WeeklyHours,
} from "glowyx-ui";
import { useEffect, useState } from "react";

/** A time at which a table is free, or was. */
export interface BookingTime {
  /** The moment: `"2026-10-09T18:00:00+01:00"`. */
  start: string;
  /** When the table is wanted again, as a moment. Default: after `stay`. */
  until?: string;
  /** Where the table stands, in a word or two: "at the bar". */
  note?: string;
  /** The most people at it. Default: any number that can be booked. */
  most?: number;
  /** Nobody can have it any more. It is no button, and a sentence names it. */
  full?: boolean;
}

/** Asks your book for one day. It may give times of other days too, which are offered when this one is full. */
export type FindTimes = (
  wish: { people: number; day: PlainDate },
  signal: AbortSignal,
) => Promise<readonly BookingTime[]>;

export const dayOf = (moment: string | number, zone: string): PlainDate =>
  toWallTime(moment, zone).slice(0, 10);

export interface DayTimes {
  free: BookingTime[];
  /** The starts at which so many people can't have a table any more. */
  full: string[];
}

const byStart = (one: BookingTime, other: BookingTime) => epochOf(one.start) - epochOf(other.start);

/** What is free for so many people on one day, from now on. Of two tables at one time, the first that fits counts. */
export function timesOn(
  times: readonly BookingTime[],
  { people, day, zone, now }: { people: number; day: PlainDate; zone: string; now: number },
): DayTimes {
  const free = new Map<number, BookingTime>();
  const full = new Map<number, string>();
  for (const time of times) {
    const start = epochOf(time.start);
    if (start <= now || dayOf(start, zone) !== day) continue;
    if (time.full || (time.most ?? people) < people) full.set(start, time.start);
    else if (!free.has(start)) free.set(start, time);
  }
  return {
    free: [...free.values()].sort(byStart),
    full: [...full]
      .filter(([start]) => !free.has(start))
      .sort(([one], [other]) => one - other)
      .map(([, start]) => start),
  };
}

/** The free times of other days nearest to the wished one: a day away counts as much as three hours of its evening. */
export function timesNear(
  times: readonly BookingTime[],
  {
    people,
    day,
    zone,
    now,
    clock = "19:30",
    count = 4,
  }: {
    people: number;
    day: PlainDate;
    zone: string;
    now: number;
    clock?: string | undefined;
    count?: number;
  },
): BookingTime[] {
  const awayFrom = ({ start }: BookingTime) => {
    const [other = day, time = clock] = toWallTime(start, zone).split("T");
    const days = Math.abs(daysBetween(day, other));
    return days * 180 + Math.abs(timeToMinutes(time.slice(0, 5)) - timeToMinutes(clock));
  };
  return [...new Set(times.map(({ start }) => dayOf(start, zone)))]
    .filter((other) => other !== day)
    .flatMap((other) => timesOn(times, { people, day: other, zone, now }).free)
    .sort((one, other) => awayFrom(one) - awayFrom(other))
    .slice(0, count)
    .sort(byStart);
}

/** The hours of one day, and the word for it when they aren't the usual ones. */
export function hoursOn(hours: WeeklyHours, day: PlainDate): Omit<HoursOverride, "date"> {
  const own = hours.overrides?.filter(({ date }) => date === day).at(-1);
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay() as Weekday;
  return own ?? { spans: hours.week[weekday] ?? [] };
}

/** The starts that a large table can wish for: every half an hour while the kitchen cooks. */
export const startsOn = (hours: WeeklyHours, day: PlainDate, stay: number, now: number) =>
  availableSpans(hours, { start: day, end: day }, { duration: stay, step: 30, now }).map(
    ({ start }) => start,
  );

/** The first day from today on which the kitchen still cooks and, if that is known, a table is free. */
export function firstDay(
  hours: WeeklyHours,
  times: readonly BookingTime[] | null,
  { people, now, days, stay }: { people: number; now: number; days: number; stay: number },
): PlainDate {
  const today = dayOf(now, hours.timeZone);
  const open = Array.from({ length: days }, (_, at) => addDays(today, at)).filter(
    (day) => startsOn(hours, day, stay, now).length > 0,
  );
  const free = (day: PlainDate) =>
    timesOn(times ?? [], { people, day, zone: hours.timeZone, now }).free.length > 0;
  return (times && open.find(free)) ?? open[0] ?? today;
}

export interface FoundTimes {
  /** `null` while they load. */
  times: readonly BookingTime[] | null;
  hasFailed: boolean;
  /** Asks once more. */
  again: () => void;
}

/** The times of the list, or of the function for this day and this number of people. */
export function useBookingTimes(
  list: readonly BookingTime[],
  find: FindTimes | undefined,
  { people, day }: { people: number; day: PlainDate | null },
): FoundTimes {
  const [round, setRound] = useState(0);
  const key = `${people} ${day} ${round}`;
  const [found, setFound] = useState<{ key: string; times: readonly BookingTime[] | null }>();
  const ask = useStableCallback((signal: AbortSignal) =>
    find && day ? find({ people, day }, signal) : undefined,
  );
  const isAsked = find !== undefined && day !== null;
  useEffect(() => {
    if (!isAsked) return;
    const control = new AbortController();
    // An answer that comes after the next question is no answer to it.
    const keep = (times: readonly BookingTime[] | null) => {
      if (!control.signal.aborted) setFound({ key, times });
    };
    Promise.resolve()
      .then(() => ask(control.signal))
      .then(
        (times) => keep(times ?? []),
        () => keep(null),
      );
    return () => control.abort();
  }, [ask, isAsked, key]);

  const again = () => setRound(round + 1);
  if (!find) return { times: list, hasFailed: false, again };
  const isFound = found?.key === key;
  return {
    times: isFound ? found.times : null,
    hasFailed: isFound && found.times === null,
    again,
  };
}
