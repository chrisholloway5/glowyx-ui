import { readTime, type TimeValue } from "./chart-time.js";

/** How finely the strokes are told apart: closer ones become one. */
export const EVENT_SLOTS = 600;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** The stretches that the cursor and the table count by. */
const STRETCHES = [
  1,
  10,
  100,
  ...[1, 5, 10, 30].map((n) => n * SECOND),
  ...[1, 5, 10, 15, 30].map((n) => n * MINUTE),
  ...[1, 3, 6, 12].map((n) => n * HOUR),
  ...[1, 7, 30, 91, 365].map((n) => n * DAY),
];

export interface EventStripRowPlace {
  /** Nothing to line this row up on. */
  unaligned: boolean;
  /** How many events fall on each place where one stands, from 0 to `EVENT_SLOTS`. */
  slots: Map<number, number>;
  /** How many fall into each stretch that has any, in order. */
  stretches: { at: number; count: number }[];
}

export interface EventStripPlaces {
  from: number;
  to: number;
  stretch: number;
  rows: EventStripRowPlace[];
}

/** Where the events of each row stand. With `alignOn`, times are counted from each row's own. */
export function eventPlaces(
  rows: readonly { id: string; events: readonly TimeValue[] }[],
  {
    from,
    to,
    alignOn,
    timeZone,
  }: {
    from?: TimeValue | undefined;
    to?: TimeValue | undefined;
    alignOn?: Record<string, TimeValue> | undefined;
    timeZone?: string | undefined;
  } = {},
): EventStripPlaces {
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  const times = rows.map(({ id, events }) => {
    const zero = alignOn ? readTime(alignOn[id], timeZone) : 0;
    const list: number[] = [];
    if (zero === null) return { unaligned: true, list };
    for (const event of events) {
      const time = readTime(event, timeZone);
      if (time === null) continue;
      const at = time - zero;
      list.push(at);
      if (at < low) low = at;
      if (at > high) high = at;
    }
    return { unaligned: false, list };
  });
  // Given ends of an axis that is lined up are milliseconds from the shared event.
  const given = (value: TimeValue | undefined) => readTime(value, timeZone);
  let start = given(from) ?? (low === Number.POSITIVE_INFINITY ? 0 : low);
  let end = given(to) ?? (high === Number.NEGATIVE_INFINITY ? start : high);
  if (!(end > start)) {
    start -= 30 * SECOND;
    end = start + MINUTE;
  }
  const span = end - start;
  const stretch = STRETCHES.find((size) => size >= span / 48) ?? Math.ceil(span / 48);

  return {
    from: start,
    to: end,
    stretch,
    rows: times.map(({ unaligned, list }) => {
      const slots = new Map<number, number>();
      const counts = new Map<number, number>();
      for (const at of list) {
        if (at < start || at > end) continue;
        const slot = Math.round(((at - start) / span) * EVENT_SLOTS);
        slots.set(slot, (slots.get(slot) ?? 0) + 1);
        // The last moment belongs to the last stretch, not to one of its own.
        const key = Math.floor(Math.min(at, end - 1) / stretch) * stretch;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      const stretches = [...counts].sort(([a], [b]) => a - b).map(([at, count]) => ({ at, count }));
      return { unaligned, slots, stretches };
    }),
  };
}

/** The strokes of a row as paths: one for single events, one for a few, one for many on one place. */
export function eventPaths(
  slots: ReadonlyMap<number, number>,
): { strength: 1 | 2 | 3; d: string }[] {
  const paths = ["", "", ""];
  for (const [slot, count] of slots) {
    const i = count > 4 ? 2 : count > 1 ? 1 : 0;
    paths[i] += `M${slot} 0V1`;
  }
  return paths.flatMap((d, i) => (d ? [{ strength: (i + 1) as 1 | 2 | 3, d }] : []));
}
