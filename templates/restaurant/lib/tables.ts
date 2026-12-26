import {
  addDays,
  availableSpans,
  type InstantLike,
  listOccurrences,
  type PlainDate,
  toInstant,
  toWallTime,
} from "glowyx-ui";
import { type Evening, evenings } from "@/content/evenings";
import { hours, tables } from "@/content/house";

/** Somebody sits at a table. `table` is its place in `chairsOf`. */
export interface Sitting {
  table: number;
  start: InstantLike;
  end: InstantLike;
}

export interface FreeTime {
  /** The moment, such as "2026-12-30T19:00:00.000Z". */
  start: string;
  /** How many tables are left that suit so many people. */
  left: number;
  /** The one to take: the smallest. */
  table: number;
}

/** Every table with its chairs, the small ones first. */
export const chairsOf: readonly number[] = tables.sizes.flatMap(({ chairs, count }) =>
  Array.from({ length: count }, () => chairs),
);

const time = (value: InstantLike) => new Date(value).getTime();

/** Two people don't sit at a table for eight. */
const suits = (chairs: number, people: number) => chairs >= people && chairs - people <= 3;

export const dayOf = (moment: InstantLike): PlainDate =>
  toWallTime(moment, hours.timeZone).slice(0, 10);

/** When an evening begins and ends on one of its days. */
export function spanOf({ starts, ends }: Pick<Evening, "starts" | "ends">, day: PlainDate) {
  const last = ends <= starts ? addDays(day, 1) : day;
  return {
    start: toInstant(`${day}T${starts}`, hours.timeZone),
    end: toInstant(`${last}T${ends}`, hours.timeZone),
  };
}

export interface Night extends Evening {
  day: PlainDate;
  start: string;
  end: string;
}

/** Closed all day, by a holiday in content/house.ts. */
const isHoliday = (day: PlainDate) =>
  hours.overrides?.some(({ date, spans }) => date === day && spans.length === 0) ?? false;

/** The evenings that aren't over, in the order in which they come. */
export function nextEvenings(now: InstantLike, days: number): Night[] {
  const today = dayOf(now);
  return evenings
    .flatMap((evening) => {
      // A rule needs a day to begin with. It is long ago, and counts only if it fits the rule.
      const from = "2024-01-01";
      const series = { start: from, rule: evening.rule };
      return [...listOccurrences(series, addDays(today, -1), addDays(today, days))]
        .filter((day) => day !== from && !isHoliday(day))
        .filter((day) => !evening.except?.includes(day.slice(5)))
        .map((day) => ({ ...evening, day, ...spanOf(evening, day) }));
    })
    .filter(({ end }) => time(end) > time(now))
    .sort((a, b) => time(a.start) - time(b.start));
}

/**
 * The times at which so many people can still have a table on a day. It follows the hours of the house, its
 * holidays, the evenings that take every table, and who sits where already.
 */
export function freeTimes(
  day: PlainDate,
  people: number,
  taken: readonly Sitting[],
  now: InstantLike,
): FreeTime[] {
  const { stay, every, notice, ahead } = tables;
  if (day > addDays(dayOf(now), ahead)) return [];
  const busy = nextEvenings(now, ahead)
    .filter((night) => night.wholeHouse && night.day === day)
    .map(({ start, end }) => ({ start, end }));
  const spans = availableSpans(
    hours,
    { start: day, end: day },
    { duration: stay, step: every, now, notice, busy },
  );
  return spans.flatMap(({ start, end }) => {
    const free = chairsOf.flatMap((chairs, table) => {
      const isTaken = taken.some(
        (sitting) =>
          sitting.table === table &&
          time(sitting.start) < time(end) &&
          time(sitting.end) > time(start),
      );
      return suits(chairs, people) && !isTaken ? [table] : [];
    });
    const [table] = free;
    return table === undefined ? [] : [{ start, left: free.length, table }];
  });
}
