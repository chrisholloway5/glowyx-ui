import { type ChartValues, movingAverage, windowSize } from "./chart-stats.js";

// Two tools show different numbers for one indicator when they start it differently, so each function
// says how it starts. They all give one entry for each row, `null` until their window is full. A missing
// value is `null` at its row and changes nothing for the rows after it. A size below 1 counts as 1.

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/**
 * An average in which newer values count for more: each has a weight of 2 / (size + 1). It begins with the
 * plain mean of its first `size` values.
 */
export function exponentialAverage(values: ChartValues, size: number): (number | null)[] {
  const length = windowSize(size);
  const weight = 2 / (length + 1);
  let seen = 0;
  let average = 0;
  return Array.from(values, (value) => {
    if (!isNumber(value)) return null;
    seen++;
    if (seen > length) average += (value - average) * weight;
    else average += value;
    if (seen === length) average /= length;
    return seen < length ? null : average;
  });
}

export interface PriceBand {
  low: number;
  /** The plain average, as `movingAverage` gives it. */
  middle: number;
  high: number;
}

/**
 * The moving average with a band around it, `width` standard deviations to each side. The deviation is
 * that of the whole window (divided by its size, not by one less).
 */
export function priceBands(values: ChartValues, size = 20, width = 2): (PriceBand | null)[] {
  const length = windowSize(size);
  const sides = isNumber(width) ? Math.max(0, width) : 0;
  const rows: number[] = [];
  for (let i = 0; i < values.length; i++) if (isNumber(values[i])) rows.push(i);
  const at = (i: number) => values[rows[i] as number] as number;

  // The mean and the sum of squares around it, from each value to the end of its block. A block is as long
  // as the window, so every window is the end of one and the start of the next, and nothing is ever taken
  // off a sum: large prices that hardly move would lose their small differences that way.
  const endMeans = new Float64Array(rows.length);
  const endSquares = new Float64Array(rows.length);
  for (let i = rows.length - 1; i >= 0; i--) {
    const blockGoesOn = (i + 1) % length !== 0 && i + 1 < rows.length;
    const count = Math.min(rows.length, i - (i % length) + length) - i;
    const mean = blockGoesOn ? (endMeans[i + 1] as number) : at(i);
    const step = at(i) - mean;
    endMeans[i] = mean + step / count;
    endSquares[i] =
      (blockGoesOn ? (endSquares[i + 1] as number) : 0) + step * (at(i) - (endMeans[i] as number));
  }

  const bands: (PriceBand | null)[] = new Array(values.length).fill(null);
  const middles = movingAverage(values, length);
  let mean = 0;
  let squares = 0;
  for (let i = 0; i < rows.length; i++) {
    const count = (i % length) + 1;
    const step = at(i) - (count === 1 ? at(i) : mean);
    mean = count === 1 ? at(i) : mean + step / count;
    squares = count === 1 ? 0 : squares + step * (at(i) - mean);
    const row = rows[i] as number;
    const middle = middles[row];
    if (!isNumber(middle)) continue;
    let all = squares;
    if (count < length) {
      const before = i - length + 1;
      const apart = mean - (endMeans[before] as number);
      all += (endSquares[before] as number) + (apart * apart * count * (length - count)) / length;
    }
    const reach = sides * Math.sqrt(all / length);
    bands[row] = { low: middle - reach, middle, high: middle + reach };
  }
  return bands;
}

/**
 * How much of the movement was upwards, from 0 to 100. It begins with the plain mean of the first `size`
 * gains and losses, so one row later than an average of that size. Then each new one has a weight of
 * 1 / size. Prices that don't move give 50.
 */
export function relativeStrength(values: ChartValues, size = 14): (number | null)[] {
  const length = windowSize(size);
  let before: number | undefined;
  let seen = 0;
  let gain = 0;
  let loss = 0;
  return Array.from(values, (value) => {
    if (!isNumber(value)) return null;
    const change = value - (before ?? value);
    if (before !== undefined) {
      seen++;
      // While the window fills up this is the plain mean of what is there.
      const count = Math.min(seen, length);
      gain += (Math.max(0, change) - gain) / count;
      loss += (Math.max(0, -change) - loss) / count;
    }
    before = value;
    if (seen < length) return null;
    // The share first: 100 × gain, divided, can come out a hair over 100.
    return gain + loss > 0 ? 100 * (gain / (gain + loss)) : 50;
  });
}

export interface AverageConvergence {
  /** The fast average less the slow one. */
  line: number;
  /** The average of the line. `null` until it has a window of lines. */
  signal: number | null;
  /** The line less its signal. */
  gap: number | null;
}

/**
 * How far a fast average has moved from a slow one, with an average of that distance as its signal. All
 * three are exponential and begin as `exponentialAverage` does.
 */
export function averageConvergence(
  values: ChartValues,
  fast = 12,
  slow = 26,
  signal = 9,
): (AverageConvergence | null)[] {
  const slowAverages = exponentialAverage(values, slow);
  const lines = exponentialAverage(values, fast).map((average, i) => {
    const slowAverage = slowAverages[i];
    return isNumber(average) && isNumber(slowAverage) ? average - slowAverage : null;
  });
  const signals = exponentialAverage(lines, signal);
  return lines.map((line, i) => {
    if (line === null) return null;
    const average = signals[i] ?? null;
    return { line, signal: average, gap: average === null ? null : line - average };
  });
}

export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
}

/**
 * Candles smoothed by the ones before them. The close is the mean of the row's four prices, the open the
 * middle of the candle before (of the row itself in the first), and high and low take both in. These
 * aren't prices anybody paid: say so beside the chart. A row with a price missing, or with its high below
 * its low, is `null`.
 */
export function averagedCandles(
  rows: readonly { [Price in keyof Candle]: Candle[Price] | null | undefined }[],
): (Candle | null)[] {
  let before: Candle | undefined;
  return rows.map(({ open, high, low, close }) => {
    if (!isNumber(open) || !isNumber(high) || !isNumber(low) || !isNumber(close)) return null;
    if (high < low) return null;
    const smoothClose = (open + high + low + close) / 4;
    const smoothOpen = before ? (before.open + before.close) / 2 : (open + close) / 2;
    before = {
      open: smoothOpen,
      high: Math.max(high, smoothOpen, smoothClose),
      low: Math.min(low, smoothOpen, smoothClose),
      close: smoothClose,
    };
    return before;
  });
}
