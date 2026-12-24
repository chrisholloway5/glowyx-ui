import { fillTemplate } from "./chart-summary.js";
import {
  formatTime,
  readTime,
  type TimeUnit,
  timeTicks,
  timeTickTexts,
  timeUnit,
} from "./chart-time.js";
import { round } from "./chart-utils.js";

/** The prices of a period. What a row doesn't have, or not as a number, is `null`. */
export interface CandlestickPrices {
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
}

/** One candle, and the rows that went into it. */
export interface CandlestickPeriod extends CandlestickPrices {
  /** The places of its first and its last row. */
  from: number;
  to: number;
  /** Why it isn't drawn: a price is missing, or its high lies below its low. */
  fault: "missing" | "order" | null;
}

const known = (values: readonly (number | null)[]) => values.filter((value) => value !== null);

/** What keeps a row out of the drawing. A line of closing prices needs no more than those. */
export function candlestickFault(
  { open, high, low, close }: CandlestickPrices,
  closeOnly = false,
): CandlestickPeriod["fault"] {
  if (close === null) return "missing";
  if (closeOnly) return null;
  if (open === null || high === null || low === null) return "missing";
  return high < low ? "order" : null;
}

/**
 * Puts each `size` rows together: the first open, the highest high, the lowest low, the last close and the sum of the
 * volume. A row with a fault counts for nothing, unless it stands alone. Periods are counted from the first row of the
 * data, so that they stay the same when another part of it shows.
 */
export function gatherCandles(
  rows: readonly CandlestickPrices[],
  size = 1,
  closeOnly = false,
): CandlestickPeriod[] {
  if (size <= 1) {
    return rows.map((row, i) => ({
      ...row,
      from: i,
      to: i,
      fault: candlestickFault(row, closeOnly),
    }));
  }
  const periods: CandlestickPeriod[] = [];
  for (let from = 0; from < rows.length; from += size) {
    const part = rows.slice(from, from + size);
    const good = part.filter((row) => candlestickFault(row, closeOnly) === null);
    const of = (key: keyof CandlestickPrices) => known(good.map((row) => row[key]));
    const most = (list: number[], pick: (a: number, b: number) => number) =>
      list.length > 0 ? list.reduce((a, b) => pick(a, b)) : null;
    periods.push({
      open: of("open")[0] ?? null,
      high: most(of("high"), Math.max),
      low: most(of("low"), Math.min),
      close: of("close").at(-1) ?? null,
      volume: most(of("volume"), (a, b) => a + b),
      from,
      to: from + part.length - 1,
      fault: good.length > 0 ? null : "missing",
    });
  }
  return periods;
}

/**
 * How many digits prices need behind the point, so that all have the same: as many as the data writes, and as many as
 * the `ticks` of an axis that is `reach` long. Prices that were computed, and have no end, count for one digit more than
 * those ticks.
 */
export function priceDigits(prices: readonly (number | null)[], reach: number, ticks = 4): number {
  let digits = 0;
  let count = 0;
  let endless = 0;
  for (const price of prices) {
    if (!price) continue;
    count++;
    // To ten figures: 0.1 + 0.2 has seventeen digits, and none of the last means anything.
    const [figures = "", power] = price.toExponential(9).split("e");
    const written = figures.replace(/0+$/, "").replace(/\D/g, "").length;
    if (written > 9) endless++;
    else digits = Math.max(digits, written - 1 - Number(power));
  }
  // Where most have no end, the others only seem to have one: each tenth of them ends in a zero by chance.
  if (endless > count / 2) digits = 0;
  let steps = 0;
  if (reach > 0) {
    // Ticks are 1, 2, 2.5, 5 or 10 times a power of ten apart.
    const [figure, power] = (reach / ticks).toExponential(6).split("e").map(Number) as [
      number,
      number,
    ];
    steps = Math.max(0, -power + (figure > 5 ? -1 : figure > 2 && figure <= 2.5 ? 1 : 0));
  }
  return Math.min(8, Math.max(digits, steps + (endless ? 1 : 0)));
}

/**
 * Where an axis of rows without nights and weekends has its names: at the first row of each day, week, month or year, as
 * its room allows. `times` are those of the rows in sight. The names are told apart: a month has its year where several
 * years show, and an hour its day.
 */
export function periodTicks(
  times: readonly number[],
  unit: TimeUnit,
  locale: Intl.LocalesArgument,
  timeZone: string,
): Map<number, string> {
  const [first, last] = [times[0], times.at(-1)];
  if (first === undefined || last === undefined) return new Map();
  const steps = timeTicks(first, last, 6, timeZone, unit);
  const places: number[] = [];
  let at = 0;
  for (const tick of steps.ticks) {
    while ((times[at] as number) < tick) at++;
    if (places.at(-1) !== at) places.push(at);
  }
  const texts = timeTickTexts(
    // By the row and not by the tick: the first one of a week that began with a holiday is a Tuesday.
    places.map((place) => times[place] as number),
    steps.unit,
    locale,
    timeZone,
  );
  const several = texts.filter(({ major }) => major).length > 1;
  let major: string | undefined;
  return new Map(
    texts.map((words, i) => {
      major = words.major ?? major;
      return [places[i] as number, several && major ? `${words.text} ${major}` : words.text];
    }),
  );
}

/** The row that a time or a name means: the one of that name, or else the first from that time on. -1 without one. */
export function rowOfPlace(
  at: string | number,
  names: readonly string[],
  times: readonly number[] | null,
  timeZone: string,
): number {
  const named = names.indexOf(String(at));
  if (named >= 0 || !times) return named;
  const time = readTime(at, timeZone);
  return time === null ? -1 : times.findIndex((own) => own >= time);
}

/** The last of a list that isn't missing. */
export const lastOf = (list: readonly (number | null)[]) => known(list).at(-1) ?? null;

/** More candles than this can't be told apart, so several rows become one. */
const MOST = 400;

type Place = string | number;
/** What an annotation has to do with places: `at` one, or `from` one `to` another, unless its axis is that of the values. */
interface Placed {
  type: string;
  axis?: string | undefined;
  at?: Place | undefined;
  from?: Place | undefined;
  to?: Place | undefined;
}

type Range = readonly [from: number, to: number] | null;

/**
 * A range of rows as one of candles, each of `size` of the `count` rows: those that lie wholly in it, and the last one,
 * which may have fewer rows. A share of a row stays one, or a drag would lose it at every step.
 */
export function candlesOfRows(range: Range, size: number, count: number) {
  if (!range) return null;
  const [from, to] = [Math.min(...range), Math.max(...range)];
  const last = Math.ceil(count / size) - 1;
  return [from / size, to >= count - 1 ? last : (to - size + 1) / size] as [number, number];
}

/** The way back: all rows of these candles. */
export const rowsOfCandles = (range: Range, size: number, count: number) =>
  range && ([range[0] * size, Math.min(count - 1, (range[1] + 1) * size - 1)] as [number, number]);

export interface CandlestickViewOptions<A> {
  prices: readonly CandlestickPrices[];
  names: readonly string[];
  /** The moment of each row, or null where its name is none. */
  read: readonly (number | null)[];
  /** The same where every row has one, in order. */
  times: readonly number[] | null;
  /** Whether the rows stand one after the other, and not at their distance in time. */
  byName: boolean;
  closeOnly: boolean;
  /** What shows, in rows or in milliseconds. */
  range: Range;
  annotations: readonly A[];
  gatheredLabel: string;
  locale: Intl.LocalesArgument;
  timeZone: string;
}

/** The candles, one for each row or for several where too many show, with their names on the axis and beside it. */
export function candlestickView<A extends { type: string }>({
  prices,
  names,
  read,
  times,
  byName,
  closeOnly,
  range,
  annotations,
  gatheredLabel,
  locale,
  timeZone,
}: CandlestickViewOptions<A>) {
  const isShown = (row: number) => {
    const at = byName ? row : (read[row] ?? Number.NaN);
    return !range || (at >= Math.min(...range) && at <= Math.max(...range));
  };
  const size = Math.max(1, Math.ceil(prices.filter((_, row) => isShown(row)).length / MOST));
  const periods = gatherCandles(prices, size, closeOnly);
  const candles = byName ? candlesOfRows(range, size, prices.length) : null;
  const asked = periods.flatMap((period, i) =>
    (candles ? i >= candles[0] && i <= candles[1] : isShown(period.from)) ? [i] : [],
  );
  // The frame never shows fewer than three, and which neighbours it adds is its own affair.
  const shown =
    asked.length > 2
      ? asked
      : periods.flatMap((_, i) => (asked.some((at) => Math.abs(at - i) < 3) ? [i] : []));

  const unit = timeUnit(read, timeZone);
  const nameOf = (row: number) => {
    const at = read[row] ?? null;
    return at === null || (byName && !times)
      ? (names[row] ?? "")
      : formatTime(at, unit, locale, timeZone);
  };
  const labels = periods.map(({ from, to }) =>
    from === to
      ? nameOf(from)
      : fillTemplate(gatheredLabel, { from: nameOf(from), to: nameOf(to), count: to - from + 1 }),
  );

  const marked = new Set<number>();
  const placeOf = (at: string | number) => {
    const row = rowOfPlace(at, names, times, timeZone);
    if (row < 0) return at;
    const place = Math.floor(row / size);
    marked.add(place);
    return labels[place] ?? at;
  };
  const placed = annotations.map((item): A => {
    const { type, axis, at, from, to } = item as Placed;
    if (!byName || axis === "value") return item;
    if (type === "band" && from !== undefined && to !== undefined)
      return { ...item, from: placeOf(from), to: placeOf(to) };
    return at === undefined ? item : { ...item, at: placeOf(at) };
  });

  // On an axis without holes the dates are names, and only the first of a day, a week or a month stands below it.
  const ticks =
    byName && times
      ? periodTicks(
          shown.map((i) => times[periods[i]?.from ?? 0] as number),
          unit,
          locale,
          timeZone,
        )
      : null;
  // One that an annotation names keeps its whole name: a month would tell a listener too little.
  const short = new Map(
    [...(ticks ?? [])].map(([at, words]) => {
      const i = shown[at] as number;
      return [i, marked.has(i) ? (labels[i] as string) : words];
    }),
  );
  return { size, periods, candles, shown, labels, short, placed, nameless: ticks === null };
}

/** What the axis of these candles has to reach, and with how many digits its prices are written. */
export function candlestickReach(
  periods: readonly CandlestickPeriod[],
  options: {
    closeOnly: boolean;
    prices: readonly CandlestickPrices[];
    baseline: "data" | "zero";
    volume: boolean;
    ticks: number;
  },
) {
  const reach = periods.flatMap(({ fault, open, high, low, close }) =>
    fault ? [] : ((options.closeOnly ? [close] : [open, high, low, close]) as number[]),
  );
  const low = reach.reduce((a, b) => Math.min(a, b), Number.POSITIVE_INFINITY);
  const high = reach.reduce((a, b) => Math.max(a, b), Number.NEGATIVE_INFINITY);
  let bottom = options.baseline === "zero" ? 0 : low;
  if (options.volume && reach.length > 0 && options.baseline === "data") {
    // Room below the candles. A price has none below zero.
    const floor = low - (high - low || Math.abs(high) / 10 || 1) * 0.4;
    bottom = low >= 0 ? Math.max(0, floor) : floor;
    reach.push(bottom);
  }
  const digits = priceDigits(
    options.prices.flatMap(({ open, close }) => [open, close]),
    high - Math.min(low, bottom),
    options.ticks,
  );
  return { reach, digits };
}

/**
 * As wide as 70% of a row, but an odd number of whole pixels: the wick then stands in the middle, and neighbours are all as
 * wide. Each step adds its pixels as soon as there is room for them. `band` is the row's share of the plot in percent.
 */
export const candleWidth = (band: number) =>
  `calc(1px${[3, 5, 7, 9, 11, 13, 17, 21, 25]
    .map(
      (at, i, all) =>
        ` + clamp(0px, (${round(band * 0.7)}cqi - ${at}px) * 9999, ${at - (all[i - 1] ?? 1)}px)`,
    )
    .join("")})`;

/**
 * Where a price stands on an axis that has numbers at `ticks`, all in percent. It moves off a number that would stick out
 * from behind it, but never past the middle between two.
 */
export function besideTicks(at: number, ticks: readonly number[]): string {
  const near = ticks.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a), -100);
  const away = round(Math.abs(at - near));
  const half = round(Math.abs((ticks[0] ?? 0) - (ticks[1] ?? 100)) / 2);
  const push = `clamp(0px, (${away}% - 3px) * 9999, max(0px, min(1rem, ${half}%) - ${away}%))`;
  return `calc(${round(at)}% ${at < near ? "-" : "+"} ${push})`;
}
