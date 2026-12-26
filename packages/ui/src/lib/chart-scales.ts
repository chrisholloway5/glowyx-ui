import { readTime, type TimeUnit, type TimeValue, timeTicks, timeUnit } from "./chart-time.js";
import { labelledIndices } from "./chart-utils.js";

/**
 * How values are spread along their axis: evenly ("linear"), by powers of ten ("log"), or by powers of ten on both sides
 * of an even stretch from -1 to 1 ("symlog"), which has a place for zero and below. "time" is even, too: its values are
 * milliseconds since 1970, its ticks days, months or hours, and zero means nothing on it.
 */
export type ValueScaleKind = "linear" | "log" | "symlog" | "time";

/** What spaces the rows: their order ("label"), their time or their number. */
export type IndexScaleKind = "label" | "time" | "number";

/**
 * An axis. Places are percentages from its start. A value axis that goes up takes `100 - at(value)` from the top.
 */
export interface ChartScale {
  /** The two ends, the smaller first. On a value axis they are at 0 and 100. */
  domain: readonly [from: number, to: number];
  /** Few and round, from small to large, never outside the domain. */
  ticks: readonly number[];
  /** The place of a value, below 0 or above 100 outside the domain. NaN for a missing one, and for one that has none. */
  at: (value: number | null | undefined) => number;
  /** The value at a place. */
  invert: (percent: number) => number;
  /** Which of the values or rows given is drawn nearest to a place, among those in sight. Null when none is. */
  nearest: (percent: number) => number | null;
  /** What the ticks of a time axis count, for `timeTickTexts`. Null or missing for the other kinds. */
  unit?: TimeUnit | null | undefined;
  /** How exactly `formatTime` has to write the values of a time axis to tell them apart. Null or missing for the others. */
  rowUnit?: TimeUnit | null | undefined;
}

/** An axis with one place for each row. `at` takes one of `values`, not the number of the row. */
export interface IndexScale extends ChartScale {
  /** The first and the last value in sight. With bands, or with one row, there is room beside them: ask `at`. */
  domain: readonly [from: number, to: number];
  /** Each row as the axis reads it: its number from 0, its time in milliseconds or its number. Null when it has none. */
  values: readonly (number | null)[];
  /** The width of the narrowest row's band in percent. 0 for points. */
  band: number;
  /** From where to where a row goes, in percent: its own band. A point begins and ends at its place. */
  extent: (row: number) => { from: number; to: number };
  unit: TimeUnit | null;
  rowUnit: TimeUnit | null;
}

export interface ValueScaleOptions {
  /** Default "linear". */
  kind?: ValueScaleKind | undefined;
  /**
   * "zero" always shows zero; "data" fits the values, with some air around them. A log scale has no zero to show, and an
   * axis of times goes from the first to the last. Default "zero".
   */
  baseline?: "zero" | "data" | undefined;
  /**
   * The exact ends of the axis, whichever comes first. Two equal ones get room around them. Zero and below don't count on
   * a log scale.
   */
  min?: number | undefined;
  max?: number | undefined;
  /** About how many stretches the ticks make. Default 4. */
  ticks?: number | undefined;
  /** For times. Default "UTC". */
  timeZone?: string | undefined;
}

export interface IndexScaleOptions<K extends IndexScaleKind = IndexScaleKind> {
  /** Default "label". */
  kind?: K | undefined;
  /** Points run from edge to edge; bands leave half a row's width at both ends. */
  mode: "point" | "band";
  /** The first and the last value in sight, in the units of the axis: row numbers, milliseconds or numbers. Null shows all. */
  range?: readonly [from: number, to: number] | null | undefined;
  /** For times. Default "UTC". */
  timeZone?: string | undefined;
  /** About how many ticks. For labels it is the most there are. Default 6. */
  ticks?: number | undefined;
  /**
   * From where to where each row goes, in milliseconds or numbers, for bins and periods of unequal length. Each row then
   * stands in the middle of its own stretch, and the axis runs from the first edge to the last. Not for labels.
   */
  extents?: readonly (readonly [from: number, to: number] | null | undefined)[] | undefined;
  /** How much room each row of labels takes beside the others, in bands. Default the same for all. */
  sizes?: readonly number[] | undefined;
}

/** What a row of each kind of axis may hold. */
export type IndexScaleRow<K extends IndexScaleKind> =
  { label: string | number | Date; time: TimeValue; number: number }[K] | null | undefined;

/** What an axis can run to. Beyond 1e300 the distance between two numbers may be infinite. */
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Math.abs(value) <= 1e300;

/** Whether two numbers differ by nothing but their last bits, or by less than numbers can be divided into. */
const same = (a: number, b: number) =>
  Math.abs(a - b) <= Math.max(Math.abs(a), Math.abs(b), 1e-293) * 1e-12;

/** Room beside a value: a part of it, or 1 where it has none, at 0 and at what is too small to be divided. */
const roomBeside = (value: number, part: number) =>
  Math.abs(value) < 1e-300 ? 1 : Math.abs(value) / part;

const countOf = (ticks: number | undefined, fallback: number) =>
  Math.min(20, Math.max(1, Math.round(ticks || fallback)));

/** Each kind's way to an even axis and back. */
const spreads: Record<
  ValueScaleKind,
  { to: (value: number) => number; from: (place: number) => number }
> = {
  linear: { to: (value) => value, from: (place) => place },
  time: { to: (value) => value, from: (place) => place },
  log: {
    to: (value) => (value > 0 ? Math.log10(value) : Number.NaN),
    from: (place) => 10 ** place,
  },
  symlog: {
    to: (value) =>
      Math.abs(value) <= 1 ? value : Math.sign(value) * (1 + Math.log10(Math.abs(value))),
    from: (place) =>
      Math.abs(place) <= 1 ? place : Math.sign(place) * 10 ** (Math.abs(place) - 1),
  },
};

/** The places between two ends, and the search for the value nearest to one. */
function places(
  values: readonly (number | null | undefined)[],
  kind: ValueScaleKind,
  low: number,
  high: number,
): Pick<ChartScale, "at" | "invert" | "nearest"> {
  const { to, from } = spreads[kind];
  const start = to(low);
  const length = to(high) - start;
  const at = (value: number | null | undefined) =>
    typeof value === "number" && Number.isFinite(value)
      ? ((to(value) - start) / length) * 100
      : Number.NaN;

  // Sorted when the first pointer comes, which on a server is never.
  let sorted: { place: number; index: number }[] | undefined;
  const sort = () =>
    values
      .map((value, index) => ({ place: at(value), index }))
      .filter(({ place }) => !Number.isNaN(place))
      .sort((a, b) => a.place - b.place || a.index - b.index);

  return {
    at,
    invert: (percent) => from(start + (length * percent) / 100),
    nearest: (percent) => {
      if (Number.isNaN(percent)) return null;
      sorted ??= sort();
      const list = sorted;
      /** The first entry at `place` or after it. */
      const search = (place: number) => {
        let first = 0;
        let end = list.length;
        while (first < end) {
          const middle = (first + end) >> 1;
          if ((list[middle] as { place: number }).place < place) first = middle + 1;
          else end = middle;
        }
        return first;
      };
      const place = Math.min(100, Math.max(0, percent));
      const next = search(place);
      const before = list[next - 1];
      const after = list[next];
      // A billionth of slack: a row at the very edge is in sight.
      const left =
        before && before.place >= -1e-9 ? place - before.place : Number.POSITIVE_INFINITY;
      const right =
        after && after.place <= 100 + 1e-9 ? after.place - place : Number.POSITIVE_INFINITY;
      if (left === Number.POSITIVE_INFINITY && right === left) return null;
      // Of several at one place the first, so that a pointer and the arrow keys agree.
      const found = left < right ? list[search((before as { place: number }).place)] : after;
      return found?.index ?? null;
    },
  };
}

/**
 * Round ticks, 1, 2, 2.5 or 5 × 10ⁿ apart, from `low` to `high`. An open end moves out to a tick, as in `niceTicks`; at a
 * closed one the ticks stay inside. There are always two at least, since the texts of an axis go by its step.
 */
function roundTicks(
  low: number,
  high: number,
  count: number,
  openLow: boolean,
  openHigh: boolean,
): number[] {
  const ticks: number[] = [];
  const raw = (high - low) / count;
  // Powers of ten are read, not calculated: engines differ in the last digit of 10 ** -7.
  const power = Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10, 20]
      .map((size) => Number(`${size}e${power}`))
      .find((size) => size >= raw * (1 - 1e-9)) ?? raw;
  const first = openLow ? Math.floor(low / step + 1e-9) : Math.ceil(low / step - 1e-9);
  const last = openHigh ? Math.ceil(high / step - 1e-9) : Math.floor(high / step + 1e-9);
  for (let i = 0; i <= last - first; i++) {
    const tick = Number(((first + i) * step).toPrecision(15));
    const inside = (openLow || tick >= low) && (openHigh || tick <= high);
    // Ends that differ in their last digits only have no two ticks between them.
    if (inside && tick !== ticks[ticks.length - 1]) ticks.push(tick);
  }
  // Up to nine, or ends a last digit apart would never come to an end.
  return ticks.length < 2 && count < 9
    ? roundTicks(low, high, count + 1, openLow, openHigh)
    : ticks;
}

/** The powers of ten from one end to the other, with 0 and the negative ones for "symlog", and `sizes` of each. */
function powers(low: number, high: number, kind: ValueScaleKind, sizes: readonly number[]) {
  const reach = Math.max(high, -low);
  const list: number[] = [];
  const start = kind === "log" ? Math.floor(Math.log10(low)) - 1 : 0;
  for (let power = start; power <= Math.log10(reach) + 2; power++) {
    for (const size of sizes) {
      const value = Number(`${size}e${power}`);
      if (value > 0 && Number.isFinite(value)) list.push(value);
    }
  }
  return kind === "log" ? list : [...list.map((value) => -value).reverse(), 0, ...list];
}

/** Ticks at powers of ten, and the ends they give. Null when so few fit that round numbers serve better. */
function powerTicks(
  low: number,
  high: number,
  kind: ValueScaleKind,
  count: number,
  openLow: boolean,
  openHigh: boolean,
): { ticks: number[]; low: number; high: number } | null {
  if (kind === "log" ? high / low < 2 : low >= -1 && high <= 1) return null;
  const most = 2 * count + 1;
  const pick = (sizes: readonly number[]) => {
    const all = powers(low, high, kind, sizes);
    let first = all.findIndex((value) => value >= low);
    if (openLow && first > 0 && (all[first] as number) > low) first--;
    let end = all.findIndex((value) => value > high);
    if (end < 0) end = all.length;
    else if (openHigh && (all[end - 1] ?? low) < high) end++;
    return all.slice(first, end);
  };

  let ticks = kind === "log" && high / low < 1000 ? pick([1, 2, 5]) : pick([1]);
  if (ticks.length > most) ticks = pick([1]);
  if (ticks.length < 2) return null;
  const ends = {
    low: openLow ? Math.min(low, ticks[0] as number) : low,
    high: openHigh ? Math.max(high, ticks[ticks.length - 1] as number) : high,
  };
  if (ticks.length > most) {
    // Every second, third… power, counted from 1.
    const all = ticks;
    for (let every = 2; ticks.length > most; every++) {
      ticks = all.filter(
        (tick) => tick === 0 || Math.round(Math.log10(Math.abs(tick))) % every === 0,
      );
    }
  }
  return { ticks, ...ends };
}

/** An axis for values that are times: from the first to the last, or to the ends given. Without any it is a day long. */
function timeScale(
  values: readonly (number | null | undefined)[],
  { min, max, ticks: count, timeZone }: ValueScaleOptions,
): ChartScale {
  const times = values.filter(isNumber);
  const ends = [min, max].filter(isNumber);
  const known = times.length > 0 || ends.length > 0 ? [...times, ...ends] : [0];
  let low = isNumber(min) ? min : known.reduce((a, b) => Math.min(a, b));
  let high = isNumber(max) ? max : known.reduce((a, b) => Math.max(a, b));
  if (low > high) [low, high] = [high, low];
  if (low === high) {
    low -= 43_200_000;
    high += 43_200_000;
  }
  const rowUnit = timeUnit(times, timeZone);
  const { ticks, unit } = timeTicks(low, high, countOf(count, 4), timeZone, rowUnit);
  return { domain: [low, high], ticks, unit, rowUnit, ...places(values, "time", low, high) };
}

/**
 * An axis for values: from zero, or fitted to them, out to round ticks. `min` and `max` are kept as given. Without values
 * it runs from 0 to 1, or on a log scale, where zero and below have no place, from 1 to 10.
 */
export function valueScale(
  values: readonly (number | null | undefined)[],
  options: ValueScaleOptions = {},
): ChartScale {
  const { kind = "linear", baseline = "zero" } = options;
  if (kind === "time") return timeScale(values, options);
  const count = countOf(options.ticks, 4);
  const log = kind === "log";
  // As above 1e300, there is no room below 1e-300 for the air around a value.
  const has = (value: number | null | undefined): value is number =>
    isNumber(value) && (!log || value >= 1e-300);

  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (!has(value)) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }

  /** What stands in for a distance where there is none. */
  const air = (value: number) => roomBeside(value, 10);
  if (low > high) {
    low = log ? 1 : 0;
    high = log ? 10 : 1;
  } else if (baseline === "zero" && !log) {
    low = Math.min(0, low);
    high = Math.max(0, high);
    // What is too small to be told from 0 counts as 0, or the axis would reach to its other side.
    if (same(low, high)) [low, high] = low < 0 ? [-1, 0] : [0, 1];
  } else {
    const equal = same(low, high);
    const pad = equal ? air(high) : kind === "linear" ? (high - low) / 20 : 0;
    // Prices don't fall below zero because the axis has air under them.
    low = low >= 0 && !equal ? Math.max(0, low - pad) : low - pad;
    high = high <= 0 && !equal ? Math.min(0, high + pad) : high + pad;
  }

  let min = has(options.min) ? options.min : undefined;
  let max = has(options.max) ? options.max : undefined;
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];
  low = min ?? low;
  high = max ?? high;
  if (low > high || same(low, high)) {
    // One end lies beyond all values, or both are the same.
    const [from, to] = [low, high];
    if (max === undefined || min !== undefined) high = from + air(from);
    if (min === undefined || max !== undefined) low = to - air(to);
  }

  const open = [min === undefined, max === undefined] as const;
  const byPower = kind === "linear" ? null : powerTicks(low, high, kind, count, ...open);
  let ticks = byPower?.ticks ?? roundTicks(low, high, count, ...open);
  // One stretch alone can begin at 0, which a log scale has no place for.
  if (log && (ticks[0] as number) <= 0) ticks = roundTicks(low, high, Math.max(2, count), ...open);
  if (open[0]) low = byPower?.low ?? ticks[0] ?? low;
  if (open[1]) high = byPower?.high ?? ticks[ticks.length - 1] ?? high;
  return { domain: [low, high], ticks, ...places(values, kind, low, high) };
}

/**
 * The axis along which the rows stand: one after the other by label, or at their true distance by time or number. Rows
 * may be in any order; one without a time or number has no place. Without any the domain is 0 to 1, without ticks.
 */
export function indexScale<K extends IndexScaleKind = "label">(
  rows: readonly IndexScaleRow<K>[],
  options: IndexScaleOptions<K>,
): IndexScale {
  const { mode, range, timeZone } = options;
  const kind: IndexScaleKind = options.kind ?? "label";
  const count = countOf(options.ticks, 6);
  const extents =
    kind === "label"
      ? undefined
      : options.extents?.map((ends) =>
          ends && isNumber(ends[0]) && isNumber(ends[1])
            ? ([Math.min(...ends), Math.max(...ends)] as const)
            : null,
        );
  const values = (rows as readonly IndexScaleRow<IndexScaleKind>[]).map((row, index) => {
    if (kind === "label") return index;
    if (extents) {
      const ends = extents[index];
      return ends ? ends[0] + (ends[1] - ends[0]) / 2 : null;
    }
    if (kind === "time") return readTime(row, timeZone);
    return isNumber(row) ? row : null;
  });
  const known = values.filter((value) => value !== null);
  if (known.some((value, i) => i > 0 && value < (known[i - 1] as number))) {
    known.sort((a, b) => a - b);
  }

  let from = known[0] ?? 0;
  let to = known[known.length - 1] ?? 1;
  const edges = extents?.flatMap((ends) => ends ?? []) ?? [];
  if (edges.length > 0) {
    from = edges.reduce((a, b) => Math.min(a, b));
    to = edges.reduce((a, b) => Math.max(a, b));
  }
  if (range && isNumber(range[0]) && isNumber(range[1])) {
    from = Math.min(...range);
    to = Math.max(...range);
  }

  // The room of a row: the distance of the closest two.
  let room = Number.POSITIVE_INFINITY;
  const gaps = extents
    ? extents.map((ends) => (ends ? ends[1] - ends[0] : 0))
    : known.slice(1).map((value, i) => value - (known[i] as number));
  for (const gap of gaps) if (gap > 0 && gap < room) room = gap;
  if (room === Number.POSITIVE_INFINITY) {
    room = kind === "label" ? 1 : kind === "time" ? 86_400_000 : roomBeside(from, 5);
  }
  const half = (mode === "band" && !extents) || from === to ? room / 2 : 0;
  const low = from - half;
  const high = to + half;

  let ticks: number[] = [];
  let unit: TimeUnit | null = null;
  let rowUnit: TimeUnit | null = null;
  if (kind === "time" && known.length > 0) {
    rowUnit = timeUnit(extents ? edges : known, timeZone);
    ({ ticks, unit } = timeTicks(from, to, count, timeZone, rowUnit));
  } else if (kind === "label") {
    const first = Math.max(0, Math.ceil(low));
    const shown = Math.min(rows.length - 1, Math.floor(high)) - first + 1;
    ticks = labelledIndices(shown, Math.ceil(shown / count)).map((index) => first + index);
  } else if (known.length > 0) {
    ticks = from === to ? [from] : roundTicks(from, to, count, false, false);
  }

  let placed = places(values, "linear", low, high);
  let band = mode === "band" ? (room / (high - low)) * 100 : 0;
  const sizes = kind === "label" && mode === "band" ? options.sizes : undefined;
  if (sizes && rows.length > 0) {
    const own = rows.map((_, row) => Math.max(1e-6, Number(sizes[row]) || 0));
    placed = unevenRows(own, low, high);
    const total = own.reduce((sum, size) => sum + size, 0);
    const seen = placed.at(rows.length - 0.5) - placed.at(-0.5);
    band = (own.reduce((a, b) => Math.min(a, b)) / total) * seen;
  }
  const { at } = placed;
  const extent = (row: number) => {
    const value = values[row] ?? null;
    const ends = extents?.[row];
    if (ends) return { from: at(ends[0]), to: at(ends[1]) };
    if (sizes && value !== null) return { from: at(value - 0.5), to: at(value + 0.5) };
    const middle = at(value);
    return { from: middle - band / 2, to: middle + band / 2 };
  };
  if (extents) placed.nearest = (percent) => rowAround(values, extent, percent);
  return { domain: [from, to], ticks, ...placed, values, band, extent, unit, rowUnit };
}

/** The row whose stretch a place lies in, or else the one whose edge is nearest, among those in sight. */
function rowAround(
  values: readonly (number | null)[],
  extent: IndexScale["extent"],
  percent: number,
): number | null {
  if (Number.isNaN(percent)) return null;
  const place = Math.min(100, Math.max(0, percent));
  let found: number | null = null;
  let least = Number.POSITIVE_INFINITY;
  values.forEach((value, row) => {
    if (value === null) return;
    const { from, to } = extent(row);
    if (to <= 1e-9 || from >= 100 - 1e-9) return;
    const distance = Math.max(from - place, place - to, 0);
    // On an edge between two it is the later one, as in a bin that is closed at its start.
    if (distance < least || (distance === 0 && from === place)) {
      found = row;
      least = distance;
    }
  });
  return found;
}

/** Rows of labels that take more or less room than one another. Row 2 goes from 1.5 to 2.5, however high it is. */
function unevenRows(
  sizes: readonly number[],
  low: number,
  high: number,
): Pick<ChartScale, "at" | "invert" | "nearest"> {
  const starts = [0];
  for (const size of sizes) starts.push((starts[starts.length - 1] as number) + size);
  const rowOf = (value: number) => Math.min(sizes.length - 1, Math.max(0, Math.floor(value + 0.5)));
  const room = (value: number) => {
    const row = rowOf(value);
    return (starts[row] as number) + (value + 0.5 - row) * (sizes[row] as number);
  };
  const start = room(low);
  const length = room(high) - start;
  const invert = (percent: number) => {
    const wanted = start + (length * percent) / 100;
    const after = starts.findIndex((edge) => edge > wanted);
    const row = after < 0 ? sizes.length - 1 : Math.max(0, after - 1);
    return row - 0.5 + (wanted - (starts[row] as number)) / (sizes[row] as number);
  };
  return {
    at: (value) =>
      typeof value === "number" && Number.isFinite(value)
        ? ((room(value) - start) / length) * 100
        : Number.NaN,
    invert,
    nearest: (percent) =>
      Number.isNaN(percent) ? null : rowOf(invert(Math.min(100 - 1e-9, Math.max(0, percent)))),
  };
}
