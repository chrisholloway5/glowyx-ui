import {
  type AvailableSpan,
  addDays,
  availableSpans,
  type InstantLike,
  listOccurrences,
  type PlainDate,
  toInstant,
} from "glowyx-ui";
import { type Evening, evenings } from "@/content/evenings";
import { hours, tables } from "@/content/house";
import { dayOf } from "./moments";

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
 * When people can sit down between two days, by day, as if every table were free. It follows the hours of the
 * house, its holidays and the evenings that take every table. A day on which nobody can isn't in it.
 */
export function openTimes(
  first: PlainDate,
  last: PlainDate,
  now: InstantLike,
): Record<PlainDate, AvailableSpan[]> {
  const { stay, every, notice, ahead } = tables;
  const farthest = addDays(dayOf(now), ahead);
  const range = { start: first, end: last < farthest ? last : farthest };
  const busy = nextEvenings(now, ahead)
    .filter((night) => night.wholeHouse)
    .map(({ start, end }) => ({ start, end }));
  const open: Record<PlainDate, AvailableSpan[]> = {};
  const options = { duration: stay, step: every, now, notice, busy };
  for (const span of availableSpans(hours, range, options)) {
    const day = dayOf(span.start);
    open[day] = [...(open[day] ?? []), span];
  }
  return open;
}

/** Those of the open times at which so many people can still have a table, with who sits where already. */
export function freeTimes(
  open: readonly AvailableSpan[],
  people: number,
  taken: readonly Sitting[],
): FreeTime[] {
  const sittings = taken.map(({ table, start, end }) => ({
    table,
    start: time(start),
    end: time(end),
  }));
  return open.flatMap(({ start, end }) => {
    const [from, to] = [time(start), time(end)];
    const free = chairsOf.flatMap((chairs, table) => {
      const isTaken = sittings.some(
        (sitting) => sitting.table === table && sitting.start < to && sitting.end > from,
      );
      return suits(chairs, people) && !isTaken ? [table] : [];
    });
    const [table] = free;
    return table === undefined ? [] : [{ start, left: free.length, table }];
  });
}
