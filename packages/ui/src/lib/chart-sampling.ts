import type { NumericKey } from "./chart-utils.js";

/** A point of a line. A `y` that is null or no finite number is a gap. */
export interface SamplePoint {
  x: number;
  y: number | null;
}

/**
 * The indices of the points to draw, when there are more than `max`. The line is cut into stretches of equal width, and
 * each keeps its first, lowest, highest and last value, so every peak is drawn at its true height. A gap keeps one
 * missing point and the values on both sides of it.
 *
 * `x` is a place in the drawing, in its order: percent or pixels, not a value that a log axis still bends. Peaks and
 * gaps come before `max`: a line with more gaps than `max` allows keeps up to five points for each piece between them.
 */
export function sampleLine(points: readonly SamplePoint[], max: number): number[] {
  if (!(points.length > max)) return points.map((_, index) => index);
  const x = (index: number) => (points[index] as SamplePoint).x;
  const y = (index: number) => (points[index] as SamplePoint).y as number;

  // The pieces between the gaps, each with its first and its last index.
  const pieces: { start: number; end: number; width: number }[] = [];
  let start = -1;
  for (let i = 0; i <= points.length; i++) {
    const point = points[i];
    const drawn = point && Number.isFinite(point.x) && Number.isFinite(point.y);
    if (drawn && start < 0) start = i;
    if (!drawn && start >= 0) {
      pieces.push({ start, end: i - 1, width: Math.abs(x(i - 1) - x(start)) });
      start = -1;
    }
  }

  const total = pieces.reduce((sum, piece) => sum + piece.width, 0);
  // Four points for each stretch, one for each gap. A piece has one stretch at least, and more by its width.
  const spare = Math.floor((max - pieces.length + 1) / 4) - pieces.length;
  const kept: number[] = [];
  for (const { start, end, width } of pieces) {
    if (kept.length > 0) kept.push((kept[kept.length - 1] as number) + 1);
    const stretches = 1 + Math.max(0, Math.floor(spare * (width / total)) || 0);
    const stretchOf = (i: number) =>
      Math.min(stretches - 1, Math.floor((Math.abs(x(i) - x(start)) / width) * stretches) || 0);

    let first = start;
    let low = start;
    let high = start;
    let stretch = 0;
    for (let i = start; i <= end + 1; i++) {
      // Never back to an earlier stretch, or places in no order would keep every point.
      const next = i > end ? stretches : Math.max(stretch, stretchOf(i));
      if (next > stretch) {
        for (const index of [first, Math.min(low, high), Math.max(low, high), i - 1]) {
          if (index !== kept[kept.length - 1]) kept.push(index);
        }
        first = i;
        low = i;
        high = i;
        stretch = next;
      } else {
        if (y(i) < y(low)) low = i;
        if (y(i) > y(high)) high = i;
      }
    }
  }
  return kept;
}

/**
 * One list of indices for lines that share their rows, such as the layers of a stack: thinned each by itself, a layer
 * and the one on it would keep different rows, and part between them. Every line's peaks and gaps are kept, and as many
 * rows as fit into `max`.
 */
export function sampleLines(lines: readonly (readonly SamplePoint[])[], max: number): number[] {
  // Lines often keep the same rows, so a fair share for each would leave most of `max` unused.
  for (let each = max; ; each = Math.floor(each * 0.75)) {
    const kept = new Set(lines.flatMap((line) => sampleLine(line, each)));
    if (!(kept.size > max && each >= 4)) return [...kept].sort((a, b) => a - b);
  }
}

/** The keys of `T` that may hold a time. */
export type TimeKey<T> = {
  [K in keyof T]-?: T[K] extends string | number | Date | null | undefined ? K : never;
}[keyof T] &
  string;

export type GroupUnit =
  "second" | "minute" | "hour" | "day" | "week" | "month" | "quarter" | "year";

/**
 * How the values of one period become one. "count" says how many there are. "first" and "last" go by time, not by the
 * order of the rows.
 */
export type GroupMethod = "count" | "sum" | "mean" | "median" | "min" | "max" | "first" | "last";

export interface GroupByTimeOptions<I extends string, K extends string> {
  /**
   * The field with each row's time: a Date, milliseconds since 1970, or ISO 8601 text. A text without a time or without
   * an offset is read in `timeZone`. Rows whose time can't be read are left out.
   */
  index: I;
  /** The length of a period. A week starts on Monday. */
  unit: GroupUnit;
  /** The fields to combine, each with its way: `{ orders: "sum", price: "mean" }`. */
  values: Readonly<Record<K, GroupMethod>>;
  /** Whose calendar the periods follow, as an IANA name. Default "UTC". */
  timeZone?: string | undefined;
  /**
   * What a period without rows holds. "zero" writes 0 for each "sum" and "count", where no rows means none, such as
   * orders by day. Everything else stays null. Default "null".
   */
  fill?: "null" | "zero" | undefined;
}

/** A period: when it starts, as text, and one value for each field, or null. */
export type TimeGroup<I extends string, K extends string> = { [Key in I]: string } & {
  [Key in K]: number | null;
};

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** The units that a clock counts. The others are counted on a calendar. */
const clock: Partial<Record<GroupUnit, number>> = { second: SECOND, minute: MINUTE, hour: HOUR };
/** The least that each unit takes, give or take a clock change. */
const shortest: Record<GroupUnit, number> = {
  second: SECOND,
  minute: MINUTE,
  hour: HOUR,
  day: DAY,
  week: 7 * DAY,
  month: 28 * DAY,
  quarter: 90 * DAY,
  year: 365 * DAY,
};
/** What Date can hold, less a margin for the zones. */
const LATEST = 8.6e15;
/** 27 years of hours are 240,000 rows. More is a stray time, not a chart. */
const MOST = 250_000;

/** The time of a date in UTC. Date.UTC itself reads the years 0 to 99 as 1900 to 1999. */
function utc(year: number, month: number, day: number, time = 0): number {
  return new Date(0).setUTCFullYear(year, month - 1, day) + time;
}

const zones = new Map<string, (time: number) => number>();

/** How far a zone's clock is ahead of UTC at `time`, in milliseconds. */
function offsetIn(timeZone: string): (time: number) => number {
  if (timeZone === "UTC") return () => 0;
  const known = zones.get(timeZone);
  if (known) return known;
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    calendar: "gregory",
    numberingSystem: "latn",
    hourCycle: "h23",
    era: "short",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  const read = (time: number) => {
    const part: Record<string, string> = {};
    for (const { type, value } of format.formatToParts(time)) part[type] = value;
    const year = part.era === "BC" ? 1 - Number(part.year) : Number(part.year);
    const clockTime =
      Number(part.hour) * HOUR + Number(part.minute) * MINUTE + Number(part.second) * SECOND;
    return utc(year, Number(part.month), Number(part.day), clockTime) - time;
  };
  // Asking Intl for every row is what makes this slow. No zone changes its clock twice in four days, so for each four
  // the offsets at both ends will do, with the second between them at which the one becomes the other.
  const size = 4 * DAY;
  const spans = new Map<number, { before: number; change: number; after: number }>();
  const offsetAt = (time: number) => {
    const from = Math.floor(time / size) * size;
    let span = spans.get(from);
    if (!span) {
      const before = spans.get(from - size)?.after ?? read(from);
      const after = spans.get(from + size)?.before ?? read(from + size);
      let change = from + size;
      for (let low = from; before !== after && change - low > SECOND; ) {
        const middle = low + Math.floor((change - low) / 2 / SECOND) * SECOND;
        if (read(middle) === before) low = middle;
        else change = middle;
      }
      span = { before, change, after };
      spans.set(from, span);
    }
    return time < span.change ? span.before : span.after;
  };
  zones.set(timeZone, offsetAt);
  return offsetAt;
}

const iso =
  /^(\d{4})(?:-(\d\d)(?:-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:[.,](\d{1,3})\d*)?)?(?:(Z)|([+-])(\d\d):?(\d\d)?)?)?)?)?$/i;

/** The moment a field holds, or null. Never `Date.parse`, which guesses, and reads some texts in the machine's zone. */
function momentOf(value: unknown, offsetAt: (time: number) => number): number | null {
  if (value instanceof Date || typeof value === "number") {
    const time = Number(value);
    return Math.abs(time) <= LATEST ? Math.floor(time) : null;
  }
  const match = typeof value === "string" ? iso.exec(value.trim()) : null;
  if (!match) return null;
  const [year, month, day, hour, minute, second] = [1, 2, 3, 4, 5, 6].map((group) =>
    Number(match[group] ?? (group === 2 || group === 3 ? 1 : 0)),
  ) as [number, number, number, number, number, number];
  const date = utc(year, month, day);
  // 30 February would turn into 2 March.
  if (new Date(date).getUTCMonth() !== month - 1 || new Date(date).getUTCDate() !== day)
    return null;
  if (hour > 23 || minute > 59 || second > 59) return null;
  const milliseconds = Number((match[7] ?? "").padEnd(3, "0"));
  const written = date + hour * HOUR + minute * MINUTE + second * SECOND + milliseconds;
  if (match[8]) return written;
  if (match[9]) {
    const offset = Number(match[10]) * HOUR + Number(match[11] ?? 0) * MINUTE;
    return written - (match[9] === "-" ? -offset : offset);
  }
  // On the zone's own clock. An hour that occurs twice is the first of the two, and one that never was is the next.
  const before = offsetAt(written - DAY);
  const after = offsetAt(written + DAY);
  const early = written - before;
  const late = written - after;
  return offsetAt(early) !== before && offsetAt(late) === after ? late : early;
}

/** The start of the period that `local` lies in. Both are the time on the zone's clock, written as if it were UTC. */
function startOf(local: number, unit: GroupUnit): number {
  const size = clock[unit];
  if (size) return Math.floor(local / size) * size;
  const day = Math.floor(local / DAY);
  if (unit === "day") return day * DAY;
  // Day 0 was a Thursday.
  if (unit === "week") return (day - ((((day + 3) % 7) + 7) % 7)) * DAY;
  const date = new Date(local);
  const month = unit === "year" ? 0 : date.getUTCMonth();
  return utc(date.getUTCFullYear(), (unit === "quarter" ? month - (month % 3) : month) + 1, 1);
}

/** Whether a zone had the day that begins at `day`. Samoa went from 29 to 31 December 2011. */
function hadDay(day: number, offsetAt: (time: number) => number): boolean {
  const noon = day + DAY / 2;
  const before = offsetAt(day - DAY);
  const after = offsetAt(day + 2 * DAY);
  return before === after || offsetAt(noon - before) === before || offsetAt(noon - after) === after;
}

/** The start of the next period on the calendar. */
function after(start: number, unit: GroupUnit): number {
  if (unit === "day") return start + DAY;
  if (unit === "week") return start + 7 * DAY;
  const date = new Date(start);
  const months = unit === "year" ? 12 : unit === "quarter" ? 3 : 1;
  return utc(date.getUTCFullYear(), date.getUTCMonth() + 1 + months, 1);
}

const dayText = (local: number) => new Date(local).toISOString().split("T")[0] as string;

/** "2026-03-29T03:00:00+02:00", with "Z" for no offset. */
function clockText(local: number, offset: number): string {
  const minutes = Math.round(Math.abs(offset) / MINUTE);
  const two = (n: number) => String(n).padStart(2, "0");
  const zone = `${offset < 0 ? "-" : "+"}${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
  return new Date(local).toISOString().replace(/\.\d+Z$/, minutes === 0 ? "Z" : zone);
}

const finite = (value: number) => (Number.isFinite(value) ? value : null);

/** The values of one period as one. A sum too large for a number is null, as any value that can't be drawn. */
function combine(values: readonly number[], method: GroupMethod): number | null {
  const count = values.length;
  if (method === "count") return count;
  if (count === 0) return null;
  if (method === "first") return values[0] as number;
  if (method === "last") return values[count - 1] as number;
  if (method === "min") return values.reduce((a, b) => Math.min(a, b));
  if (method === "max") return values.reduce((a, b) => Math.max(a, b));
  if (method === "median") {
    const sorted = [...values].sort((a, b) => a - b);
    const low = sorted[Math.floor((count - 1) / 2)] as number;
    const high = sorted[Math.floor(count / 2)] as number;
    return low + (high - low) / 2;
  }
  const sum = values.reduce((a, b) => a + b, 0);
  if (method === "sum") return finite(sum);
  // The parts of the mean fit where their sum doesn't.
  return finite(sum) === null ? values.reduce((a, b) => a + b / count, 0) : sum / count;
}

/**
 * One row for each period between the first and the last, in order, also for those without rows: a month without orders
 * is a month, not a shorter axis. The index is text that a chart can write and read: "2026-03-01" for a day and longer,
 * "2026-03-29T03:00:00+02:00" below. Throws a RangeError for a time zone that doesn't exist, and for more than 250,000
 * periods, which one stray time makes.
 */
export function groupByTime<
  T extends object,
  I extends TimeKey<T>,
  K extends Exclude<NumericKey<T>, I>,
>(rows: readonly T[], options: GroupByTimeOptions<I, K>): TimeGroup<I, K>[] {
  const { index, unit, values, timeZone = "UTC", fill = "null" } = options;
  const keys = Object.keys(values) as K[];
  const offsetAt = offsetIn(timeZone);
  const size = clock[unit];

  const timed = rows
    .map((row) => ({ row, time: momentOf(row[index], offsetAt) }))
    .filter((item): item is { row: T; time: number } => item.time !== null)
    .sort((a, b) => a.time - b.time);

  /** By start. An hour's is a moment, because on some nights it comes twice; a day's is its date. */
  const periods = new Map<number, { text: string; lists: number[][] | null }>();
  const periodAt = (time: number) => {
    const offset = offsetAt(time);
    const local = startOf(time + offset, unit);
    let start = size ? local - offset : local;
    // An hour cut short by a clock change can seem to begin with the one before it. It comes after that one.
    if (size && offsetAt(start) !== offset) start += 1;
    let period = periods.get(start);
    if (!period) {
      period = { text: size ? clockText(local, offset) : dayText(local), lists: null };
      periods.set(start, period);
    }
    return period;
  };

  const first = timed[0];
  const last = timed[timed.length - 1];
  if (!first || !last) return [];
  const from = periodAt(first.time);
  const to = periodAt(last.time);
  // Before a single one is made, or the page would stand still first.
  if ((last.time - first.time) / shortest[unit] > MOST) {
    throw new RangeError(
      `groupByTime: from ${from.text} to ${to.text} there are more than ${MOST} periods of a ${unit}. Is a time wrong?`,
    );
  }
  if (size) {
    for (let time = first.time; time < last.time; time += size) {
      periodAt(time);
      if (offsetAt(time) === offsetAt(time + size)) continue;
      // Where a clock changes by half an hour, or at a quarter to three, an hour is cut short and a step can miss it.
      const next = Math.min(time + size, last.time);
      for (let minute = time; minute < next; minute += MINUTE) periodAt(minute);
    }
  } else {
    const [start = 0, end = start] = periods.keys();
    for (let day = after(start, unit); day < end; day = after(day, unit)) {
      if (unit !== "day" || hadDay(day, offsetAt)) {
        periods.set(day, { text: dayText(day), lists: null });
      }
    }
  }

  for (const { row, time } of timed) {
    const period = periodAt(time);
    period.lists ??= keys.map(() => []);
    keys.forEach((key, k) => {
      const value: unknown = row[key];
      if (typeof value === "number" && Number.isFinite(value)) period.lists?.[k]?.push(value);
    });
  }

  return [...periods]
    .sort(([a], [b]) => a - b)
    .map(([, { text, lists }]) => {
      const group: Record<string, string | number | null> = { [index]: text };
      keys.forEach((key, k) => {
        const none = fill === "zero" && /^(sum|count)$/.test(values[key]) ? 0 : null;
        group[key] = lists ? combine(lists[k] as number[], values[key]) : none;
      });
      return group as TimeGroup<I, K>;
    });
}
