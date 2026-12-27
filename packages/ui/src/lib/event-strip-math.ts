import {
  formatTime,
  readTime,
  type TimeTicks,
  type TimeUnit,
  type TimeValue,
  timeTicks,
  timeTickTexts,
} from "./chart-time.js";

/** How finely the strokes are told apart: closer ones become one. */
export const EVENT_SLOTS = 600;

/** About how many stretches the cursor and the table count by. */
const STRETCHES = 16;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 86_400_000;
const LENGTHS = {
  day: DAY,
  hour: 3_600_000,
  minute: MINUTE,
  second: SECOND,
  millisecond: 1,
} as const;

export interface EventStretch {
  from: number;
  to: number;
  count: number;
}

export interface EventStripRowPlace {
  /** Nothing to line this row up on. */
  unaligned: boolean;
  /** How many events fall on each place where one stands, from 0 to `EVENT_SLOTS`. */
  slots: Map<number, number>;
  /** How many fall into each stretch that has any, in order. One on a border belongs to the later stretch. */
  stretches: EventStretch[];
}

export interface EventStripPlaces {
  from: number;
  to: number;
  /** What the borders between the stretches count: whole hours, whole days. */
  unit: TimeUnit;
  rows: EventStripRowPlace[];
}

/**
 * Where a line is cut into stretches, both ends with it: at round times of the zone's clock and calendar, and lined up at
 * round lengths from the shared event.
 */
function cuts(from: number, to: number, timeZone: string | undefined, isLength: boolean) {
  const { ticks, unit } = isLength ? lengths(from, to) : timeTicks(from, to, STRETCHES, timeZone);
  return { unit, at: [from, ...ticks.filter((tick) => tick > from && tick < to), to] };
}

function lengths(from: number, to: number): TimeTicks {
  const { ticks, unit } = timeTicks(0, to - from, STRETCHES);
  // Weeks and months of a calendar are no lengths.
  const isShort = (ticks[1] ?? DAY) < DAY;
  const step = isShort ? (ticks[1] as number) : Math.ceil((to - from) / STRETCHES / DAY) * DAY;
  const first = Math.ceil(from / step);
  const count = Math.floor(to / step) - first + 1;
  return {
    ticks: Array.from({ length: count }, (_, i) => (first + i) * step),
    unit: isShort ? unit : "day",
  };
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
  const { at: borders, unit } = cuts(start, end, timeZone, alignOn !== undefined);

  return {
    from: start,
    to: end,
    unit,
    rows: times.map(({ unaligned, list }) => {
      const slots = new Map<number, number>();
      const counts = new Map<number, number>();
      for (const at of list) {
        if (at < start || at > end) continue;
        const slot = Math.round(((at - start) / span) * EVENT_SLOTS);
        slots.set(slot, (slots.get(slot) ?? 0) + 1);
        // The last border that isn't after it. The very end belongs to the last stretch.
        let low = 0;
        let high = borders.length - 1;
        while (high - low > 1) {
          const middle = (low + high) >> 1;
          if ((borders[middle] as number) <= at) low = middle;
          else high = middle;
        }
        counts.set(low, (counts.get(low) ?? 0) + 1);
      }
      const stretches = [...counts]
        .sort(([a], [b]) => a - b)
        .map(([i, count]) => ({
          from: borders[i] as number,
          to: borders[i + 1] as number,
          count,
        }));
      return { unaligned, slots, stretches };
    }),
  };
}

/** Where a stroke begins, from the top of its row: the more events, the taller. */
const TOPS = [0.4, 0.2, 0] as const;

/** The strokes of a row as paths: one for single events, one for a few, one for many on one place. */
export function eventPaths(
  slots: ReadonlyMap<number, number>,
): { strength: 1 | 2 | 3; d: string }[] {
  const paths = ["", "", ""];
  for (const [slot, count] of slots) {
    const i = count > 4 ? 2 : count > 1 ? 1 : 0;
    paths[i] += `M${slot} ${TOPS[i]}V1`;
  }
  return paths.flatMap((d, i) => (d ? [{ strength: (i + 1) as 1 | 2 | 3, d }] : []));
}

/** How the times of a strip are written, each no finer than it has to be to tell it from the next. */
export function eventTexts(
  places: EventStripPlaces,
  {
    isLinedUp,
    locale,
    timeZone,
  }: { isLinedUp: boolean; locale: Intl.LocalesArgument; timeZone: string },
) {
  const isClock = (unit: TimeUnit) => unit in LENGTHS && unit !== "day";
  const dayOf = (at: number) => formatTime(at, "day", locale, timeZone);
  /** A time in full, or without its day. An hour that comes twice keeps the offset that tells which. */
  const clock = (at: number, unit: TimeUnit, isShort: boolean) => {
    const full = formatTime(at, unit, locale, timeZone);
    const [short] = timeTickTexts([at], unit, locale, timeZone);
    return isShort ? full.slice(Math.max(0, full.indexOf(short?.text ?? ""))) : full;
  };
  /** Lined up, a time is how long after the shared event. */
  const after = (at: number, unit: TimeUnit) =>
    new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      signDisplay: "exceptZero",
      maximumFractionDigits: 1,
    }).format(at / LENGTHS[unit as "day"]);

  const isOneDay = dayOf(places.from) === dayOf(places.to);
  const time = (at: number, unit = places.unit) =>
    isLinedUp ? after(at, unit) : clock(at, unit, isOneDay && isClock(unit));

  /** Where a stretch begins and ends. */
  const between = ({ from, to }: { from: number; to: number }): [from: string, to: string] => {
    const written = (unit: TimeUnit): [string, string] => [
      time(from, unit),
      isLinedUp ? after(to, unit) : clock(to, unit, isClock(unit) && dayOf(from) === dayOf(to)),
    ];
    // The ends of the line are no round times: written like the others, one may read as the border beside it.
    for (const unit of [places.unit, "minute", "second"] as const) {
      const [first, last] = written(unit);
      if (first !== last) return [first, last];
    }
    return written("millisecond");
  };

  const ends = [places.from, (places.from + places.to) / 2, places.to];
  const span = places.to - places.from;
  const largest = (["day", "hour", "minute", "second"] as const).find(
    (unit) => span >= 2 * LENGTHS[unit],
  );
  const axis: { at: number; text: string; major?: string | undefined }[] = isLinedUp
    ? ends.map((at) => ({ at, text: after(at, largest ?? "millisecond") }))
    : timeTickTexts(ends, isClock(places.unit) ? places.unit : "day", locale, timeZone).map(
        (tick, i) => ({ ...tick, at: ends[i] as number }),
      );
  return { time, between, axis };
}

/** What the cursor goes through: every stretch with events, and a row without any once. */
export interface EventMark {
  row: number;
  /** Null for a row without events. */
  stretch: EventStretch | null;
}

export function eventMarks({ rows }: Pick<EventStripPlaces, "rows">): EventMark[] {
  return rows.flatMap<EventMark>((row, i) =>
    row.stretches.length === 0
      ? [{ row: i, stretch: null }]
      : row.stretches.map((stretch) => ({ row: i, stretch })),
  );
}

/** The mark of a row that is nearest to a time, or null for a row that isn't there. */
export function nearestMark(marks: readonly EventMark[], row: number, at: number): number | null {
  let best: number | null = null;
  let least = Number.POSITIVE_INFINITY;
  marks.forEach((mark, i) => {
    const { from, to } = mark.stretch ?? { from: at, to: at };
    const off = Math.max(from - at, at - to, 0);
    if (mark.row === row && off < least) {
      best = i;
      least = off;
    }
  });
  return best;
}

/** Where a key leads: along a row, or to the same time in the next one. Null leaves the key to the slider. */
export function stepMark(
  marks: readonly EventMark[],
  now: number,
  key: string,
  start: number,
): number | null {
  const mark = marks[now];
  if (!mark) return null;
  if (key === "ArrowUp" || key === "ArrowDown") {
    const at = mark.stretch ? (mark.stretch.from + mark.stretch.to) / 2 : start;
    return nearestMark(marks, mark.row + (key === "ArrowUp" ? -1 : 1), at) ?? now;
  }
  if (key === "ArrowLeft" || key === "ArrowRight") {
    const next = now + (key === "ArrowLeft" ? -1 : 1);
    return marks[next]?.row === mark.row ? next : now;
  }
  const isInRow = marks.map((other) => other.row === mark.row);
  return key === "Home" ? isInRow.indexOf(true) : key === "End" ? isInRow.lastIndexOf(true) : null;
}
