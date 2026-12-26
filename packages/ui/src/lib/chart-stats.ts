/** Numbers as rows have them. What isn't a finite number counts as missing everywhere in this file. */
export type ChartValues = readonly (number | null | undefined)[];

/** A stretch of values: from `from` up to, but without, `to`. The last of a row of bins has `to` as well. */
export interface Bin {
  from: number;
  to: number;
  count: number;
}

interface Limits {
  /** Values below it are left out, and nothing starts before it. */
  min?: number | undefined;
  /** Values above it are left out, and nothing goes on after it. */
  max?: number | undefined;
}

/**
 * How wide the bins are: one of `count`, `width` and `edges`, or none of them for a width that suits the
 * values. Only where whole numbers get a bin each do the first and the last reach half a step past a limit.
 */
export type BinOptions =
  | (Limits & {
      /** About how many bins, so that their edges stay round. Between a `min` and a `max` exactly as many. */
      count?: number | undefined;
      width?: never | undefined;
      edges?: never | undefined;
    })
  | (Limits & {
      /** Taken as it is, unless it would make more than 200 bins. */
      width: number;
      count?: never | undefined;
      edges?: never | undefined;
    })
  | {
      /**
       * The bins' own ends, or the bins of all values together, for several groups that share them. Every
       * bin comes back, also without a value.
       */
      edges: readonly number[] | readonly Bin[];
      count?: never | undefined;
      width?: never | undefined;
      min?: never | undefined;
      max?: never | undefined;
    };

const MOST_BINS = 200;

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const positive = (value: number | undefined): number | undefined =>
  isNumber(value) && value > 0 ? value : undefined;

/** The numbers from `low` to `high`, in order. */
function sorted(values: ChartValues, low?: number, high?: number): Float64Array {
  const kept = new Float64Array(values.length);
  let count = 0;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (!isNumber(value) || value < (low ?? value) || value > (high ?? value)) continue;
    // Plus 0 turns -0 into 0.
    kept[count++] = value + 0;
  }
  // Numbers by their size, not as text: a typed array does so by itself.
  return kept.subarray(0, count).sort();
}

const first = (values: Float64Array) => values[0] as number;
const last = (values: Float64Array) => values[values.length - 1] as number;

/** The value at a percentage of the way through, on a straight line between the two beside it. */
function valueAt(values: Float64Array, percent: number): number {
  const place = ((values.length - 1) * percent) / 100;
  const below = values[Math.floor(place)] as number;
  const above = values[Math.ceil(place)] as number;
  return below + (above - below) * (place - Math.floor(place));
}

/** The mean, which float noise can't push past the smallest or largest value. */
function meanOf(values: Float64Array): number {
  let sum = 0;
  for (const value of values) sum += value;
  return Math.min(last(values), Math.max(first(values), sum / values.length));
}

/**
 * The next 1, 2, 2.5 or 5 × 10ⁿ. For whole numbers a whole one without 2.5, which would hold three
 * of them, then two. Read from the number's text: powers and logarithms may differ between browsers.
 */
function roundStep(atLeast: number, whole: boolean): number {
  const [figures, exponent] = (whole ? Math.max(1, atLeast) : atLeast).toExponential().split("e");
  const steps = whole && exponent === "+0" ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  const step = steps.find((size) => size >= Number(figures) * (1 - 1e-9)) ?? 10;
  return Number(`${step}e${exponent}`);
}

/** Without the noise of 3 × 0.1. */
const clean = (value: number, figures = 15) => Number(value.toPrecision(figures));

/** `count` equal steps between two ends, which come back as they are. */
const between = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) =>
    i === 0 ? from : i === count ? to : clean(from + (to - from) * (i / count)),
  );

/** The ends of the bins for values that are all within the limits. */
function edgesFor(values: Float64Array, options: BinOptions, min?: number, max?: number) {
  const start = min ?? first(values);
  const end = max ?? last(values);
  const span = end - start;
  const whole = values.every((value) => Number.isInteger(value) && Math.abs(value) < 1e15);
  const width = positive(options.width);
  const count = positive(options.count);

  // Freedman and Diaconis: twice the box, divided by the cube root of the count. When half the values
  // are equal there is no box, and Sturges's rule goes by the count alone.
  const box = valueAt(values, 75) - valueAt(values, 25);
  const parts = count && Math.min(MOST_BINS, Math.max(1, Math.round(count)));
  const wished = parts
    ? span / parts
    : box > 0
      ? (2 * box) / Math.cbrt(values.length)
      : span / Math.ceil(Math.log2(values.length) + 1);
  // Two bins may come on top, one at each end.
  const widest = roundStep(span / (MOST_BINS - 2), whole);
  let step = width ?? Math.max(widest, roundStep(wished, whole));

  // Equal parts of the room. Whole numbers keep whole steps: parts of 5.2 hold six of them, then five.
  if (span > 0 && min !== undefined && max !== undefined && !width && (count || !whole)) {
    return between(min, max, parts || Math.max(1, Math.round(span / step)));
  }
  // A bin for each whole number has it in its middle. With the edges on the numbers, the last bin, closed
  // at both ends, would hold two of them.
  const single = step === 1 || (!width && !count && span < 20);
  if (whole && single && span < MOST_BINS && Number.isInteger(start) && Number.isInteger(end)) {
    return Array.from({ length: span + 2 }, (_, i) => start - 0.5 + i);
  }
  if (span === 0) {
    // A width that is lost in the last digits of the value would make no bin at all.
    const isSeen = width && clean(start - width) < start && clean(start + width) > start;
    step = isSeen ? width : roundStep(Math.abs(start) / 10 || 1, false);
    if (min !== undefined) return [min, clean(min + step)];
    if (max !== undefined) return [clean(max - step), max];
    const from = clean(Math.floor(start / step + 1e-9) * step);
    return [Math.min(start, from), Math.max(start, clean(from + step))];
  }

  // Steps are counted from 0, or from the limit that is given.
  const origin = min ?? max ?? 0;
  const stepsTo = () => [
    Math.floor((start - origin) / step + 1e-9),
    Math.ceil((end - origin) / step - 1e-9),
  ];
  let [from, to] = stepsTo() as [number, number];
  if (!(to - from <= MOST_BINS)) {
    step = widest;
    [from, to] = stepsTo() as [number, number];
  }
  const edges = Array.from({ length: Math.max(1, to - from) + 1 }, (_, i) =>
    clean(origin + (from + i) * step),
  );
  // The noise of a division must not leave a value outside, nor the last step go past the limit.
  edges[0] = min ?? Math.min(start, edges[0] as number);
  const final = edges[edges.length - 1] as number;
  edges[edges.length - 1] = max ?? Math.max(end, final);
  return edges;
}

/**
 * Counts values into bins next to each other. Each is closed at its start and open at its end, the last
 * one closed at both: a value on an edge is in the next bin, and all counts together are the number of
 * values. The width follows Freedman and Diaconis, then goes up to the next round number, for at most
 * 200 bins. Up to twenty whole numbers get a bin each, with the number in its middle, and so do more of
 * them where a bin is 1 wide.
 *
 * No values give no bins.
 */
export function bins(values: ChartValues, options: BinOptions = {}): Bin[] {
  let min = isNumber(options.min) ? options.min : undefined;
  let max = isNumber(options.max) ? options.max : undefined;
  let edges: ArrayLike<number> = [];
  if (options.edges) {
    edges = sorted(
      (options.edges as readonly (number | Bin)[]).flatMap((edge) =>
        typeof edge === "number" ? edge : [edge.from, edge.to],
      ),
    );
    min = edges[0];
    max = edges[edges.length - 1];
  }
  const kept = sorted(values, min, max);
  if (!options.edges && kept.length > 0) edges = edgesFor(kept, options, min, max);

  const counted: Bin[] = [];
  let from = edges[0];
  for (let i = 1; i < edges.length; i++) {
    const to = edges[i] as number;
    if (from === undefined || to <= from) continue;
    counted.push({ from, to, count: 0 });
    from = to;
  }
  let at = 0;
  for (const value of kept) {
    while (at < counted.length - 1 && value >= (counted[at] as Bin).to) at++;
    const bin = counted[at];
    if (bin) bin.count++;
  }
  return counted;
}

/**
 * The value that `percent` of all values are at or below: 50 is the median, 95 the 95th percentile.
 * Between two values it goes in a straight line, the method that spreadsheets call inclusive.
 */
export function percentile(values: ChartValues, percent: number): number | null {
  const kept = sorted(values);
  if (kept.length === 0 || Number.isNaN(percent)) return null;
  return valueAt(kept, Math.min(100, Math.max(0, percent)));
}

export interface Quartiles {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  /** Where the lower whisker ends. */
  low: number;
  /** Where the upper whisker ends. */
  high: number;
  /** The values beyond the whiskers, in ascending order. */
  outliers: number[];
  mean: number;
  /** How many values there were. */
  count: number;
}

export interface QuartilesOptions {
  /**
   * "tukey" ends the whiskers at the last values within one and a half boxes of the box, "range" at the
   * smallest and the largest. Default "tukey".
   */
  whiskers?: "tukey" | "range" | undefined;
}

/**
 * The numbers of a box plot. Quartiles lie on a straight line between two values, the method that
 * spreadsheets call inclusive. Whiskers end at a value that was measured, or at the box when none lies
 * between the box and their limit, so the numbers are always in order. `null` without values.
 */
export function quartiles(
  values: ChartValues,
  { whiskers = "tukey" }: QuartilesOptions = {},
): Quartiles | null {
  const kept = sorted(values);
  if (kept.length === 0) return null;
  const q1 = valueAt(kept, 25);
  const q3 = valueAt(kept, 75);
  // A hair more, or the noise of 0.6 - 0.34 makes an outlier of a value that lies right on the limit.
  const noise = 1e-14 * Math.max(Math.abs(q1), Math.abs(q3));
  const reach = whiskers === "range" ? Number.POSITIVE_INFINITY : 1.5 * (q3 - q1) + noise;
  const within = kept.filter((value) => value >= q1 - reach && value <= q3 + reach);
  return {
    min: first(kept),
    q1,
    median: valueAt(kept, 50),
    q3,
    max: last(kept),
    low: Math.min(q1, first(within)),
    high: Math.max(q3, last(within)),
    outliers: Array.from(kept.filter((value) => value < q1 - reach || value > q3 + reach)),
    mean: meanOf(kept),
    count: kept.length,
  };
}

/** Silverman's width: 0.9 × the smaller of the standard deviation and the box ÷ 1.34, × the count to the power of -0.2. */
function silverman(values: Float64Array): number {
  const span = last(values) - first(values);
  // Equal values have no spread: a narrow bell, in proportion to the value.
  if (span === 0) return Math.abs(first(values)) / 10 || 1;
  const mean = meanOf(values);
  let squares = 0;
  // In parts of the span, so that no square is too large or too small for a computer.
  for (const value of values) squares += ((value - mean) / span) ** 2;
  const deviation = Math.sqrt(squares / (values.length - 1)) * span;
  const box = (valueAt(values, 75) - valueAt(values, 25)) / 1.34;
  return clean(0.9 * (box > 0 ? Math.min(deviation, box) : deviation) * values.length ** -0.2, 12);
}

/**
 * The width of smoothing `density` takes by itself, by Silverman's rule. Take it from all groups
 * together and pass it to each, or a rough curve stands beside a smooth one. `undefined` without values.
 */
export function densityBandwidth(values: ChartValues): number | undefined {
  const kept = sorted(values);
  return kept.length > 0 ? silverman(kept) : undefined;
}

export interface DensityOptions extends Limits {
  /** The width of smoothing, in the unit of the values. Default: `densityBandwidth` of them. */
  bandwidth?: number | undefined;
  /** How many points the curve has, up to 2,000. Default: at least 64, and two for each bandwidth. */
  points?: number | undefined;
  /** Where the curve starts. Default: three bandwidths before the smallest value, or `min`. */
  from?: number | undefined;
  /** Where the curve ends. Default: three bandwidths after the largest value, or `max`. */
  to?: number | undefined;
}

/**
 * How closely the values lie, as a curve whose area is 1: Gaussian kernels with Silverman's width.
 * `min` and `max` are limits no value can pass, such as 0 for an age. The curve stops there, and what
 * would have run past them is folded back, so the area stays 1. `from` and `to` only choose the part
 * that is drawn. Points stand at equal distances, and none come back when there is nothing to draw.
 */
export function density(
  values: ChartValues,
  options: DensityOptions = {},
): { x: number; y: number }[] {
  const min = isNumber(options.min) ? options.min : undefined;
  const max = isNumber(options.max) ? options.max : undefined;
  const kept = sorted(values, min, max);
  if (kept.length === 0) return [];
  const room = min !== undefined && max !== undefined ? max - min : undefined;
  if (room === 0) return [];
  // From the width of the whole room on, the curve is flat.
  const width = Math.min(positive(options.bandwidth) ?? silverman(kept), room ?? Number.MAX_VALUE);
  const from = Math.max(
    isNumber(options.from) ? options.from : first(kept) - 3 * width,
    min ?? -Number.MAX_VALUE,
  );
  const to = Math.min(
    isNumber(options.to) ? options.to : last(kept) + 3 * width,
    max ?? Number.MAX_VALUE,
  );
  if (!(to > from)) return [];
  const count = positive(options.points) ?? Math.max(64, Math.ceil(((to - from) / width) * 2));

  // Values closer than a twentieth of the width count as one with their weight. Nobody can see the
  // difference (under 0.01%), and 100,000 values take as long as a few hundred.
  const centres: number[] = [];
  const weights: number[] = [];
  let start = Number.NEGATIVE_INFINITY;
  let sum = 0;
  let weight = 0;
  for (const value of kept) {
    if (value - start > width / 20) {
      start = value;
      sum = 0;
      weight = 0;
      centres.push(value);
      weights.push(0);
    }
    sum += value - start;
    weight++;
    centres[centres.length - 1] = start + sum / weight;
    weights[weights.length - 1] = weight;
  }

  /** What all kernels add up to at x. Beyond six widths one adds less than a millionth of a percent. */
  const heightAt = (x: number) => {
    let low = 0;
    let high = centres.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((centres[middle] as number) < x - 6 * width) low = middle + 1;
      else high = middle;
    }
    let height = 0;
    for (let i = low; i < centres.length; i++) {
      const distance = ((centres[i] as number) - x) / width;
      if (distance > 6) break;
      height += (weights[i] as number) * Math.exp((-distance * distance) / 2);
    }
    return height;
  };

  const squareRootOfTwoPi = 2.5066282746310002;
  return between(from, to, Math.min(2_000, Math.max(2, Math.floor(count))) - 1).map((x) => {
    let height = 0;
    if (room !== undefined && min !== undefined) {
      // Between two limits the folds are folded again, like the pictures in two mirrors.
      for (let fold = -3; fold <= 3; fold++) {
        height += heightAt(x + 2 * fold * room) + heightAt(2 * min - x + 2 * fold * room);
      }
    } else {
      height = heightAt(x);
      const limit = min ?? max;
      if (limit !== undefined) height += heightAt(2 * limit - x);
    }
    // To twelve figures: the last ones of an exponential may differ between a server and a browser.
    return { x, y: clean(height / kept.length / width / squareRootOfTwoPi, 12) };
  });
}

/** Pairs as rows have them. One without a finite x or y is left out. */
export type ChartPairs = readonly {
  x: number | null | undefined;
  y: number | null | undefined;
}[];

function pairsOf(points: ChartPairs): { x: Float64Array; y: Float64Array } {
  const x = new Float64Array(points.length);
  const y = new Float64Array(points.length);
  let count = 0;
  for (const point of points) {
    if (!isNumber(point?.x) || !isNumber(point.y)) continue;
    x[count] = point.x;
    y[count++] = point.y;
  }
  return { x: x.subarray(0, count), y: y.subarray(0, count) };
}

/** The mean and the largest distance from it, which is 0 only when all values are the same. */
function centreOf(values: Float64Array): { mean: number; reach: number } {
  let sum = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    sum += value;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  if (min === max) return { mean: min, reach: 0 };
  const mean = sum / values.length;
  return { mean, reach: Math.max(max - mean, mean - min) };
}

export interface LinearTrend {
  /** How much y rises for each 1 of x. */
  slope: number;
  /** y where x is 0. */
  intercept: number;
  /** The share of the rise and fall of y that the line explains, from 0 to 1. */
  r2: number;
  /** How many points it is drawn from. */
  count: number;
}

/**
 * The straight line with the least squares of its distances in y. When all y are the same it is level
 * and `r2` is 0: there is nothing to explain. `null` without two different x.
 */
export function linearTrend(points: ChartPairs): LinearTrend | null {
  const { x, y } = pairsOf(points);
  if (x.length < 2) return null;
  const across = centreOf(x);
  const up = centreOf(y);
  if (across.reach === 0) return null;
  const count = x.length;
  if (up.reach === 0) return { slope: 0, intercept: up.mean, r2: 0, count };
  let xx = 0;
  let xy = 0;
  let yy = 0;
  // From the mean and in parts of the reach: times are large and close together.
  for (let i = 0; i < count; i++) {
    const dx = ((x[i] as number) - across.mean) / across.reach;
    const dy = ((y[i] as number) - up.mean) / up.reach;
    xx += dx * dx;
    xy += dx * dy;
    yy += dy * dy;
  }
  const slope = (xy / xx) * (up.reach / across.reach);
  return {
    slope,
    intercept: up.mean - slope * across.mean,
    r2: Math.min(1, (xy / xx) * (xy / yy)),
    count,
  };
}

/** How many points a smooth trend has: enough for a curve across any chart. */
const TREND_POINTS = 80;

/** From how many points on neighbours are taken together. The line stays the same to the eye. */
const TREND_ROWS = 2_000;

/** The mean of each run of `size` values. */
const inRuns = (values: Float64Array, size: number) =>
  Float64Array.from({ length: Math.ceil(values.length / size) }, (_, run) => {
    const part = values.subarray(run * size, (run + 1) * size);
    return part.reduce((sum, value) => sum + value, 0) / part.length;
  });

/**
 * A line that bends with the points (LOESS): at each of 80 places from the smallest to the largest x, a
 * straight line through the nearest points, the closer ones counting for more. `span` is the share of
 * all points that each place looks at: less follows closer, more is calmer. An outlier pulls the line
 * towards it, as nothing is left out. Where points are few it leans on the straight line through all of
 * them, so that it never runs far off between two.
 */
export function smoothTrend(points: ChartPairs, span = 0.5): { x: number; y: number }[] {
  let { x, y } = pairsOf(points);
  if (x.length === 0) return [];
  if (x.some((value, i) => i > 0 && value < (x[i - 1] as number))) {
    const given = { x, y };
    const order = Uint32Array.from(x, (_, i) => i).sort(
      (a, b) => (given.x[a] as number) - (given.x[b] as number) || a - b,
    );
    x = Float64Array.from(order, (i) => given.x[i] as number);
    y = Float64Array.from(order, (i) => given.y[i] as number);
  }
  const from = first(x);
  const to = last(x);
  if (from === to) return [{ x: from, y: centreOf(y).mean }];
  if (x.length > TREND_ROWS) {
    const size = Math.ceil(x.length / TREND_ROWS);
    x = inRuns(x, size);
    y = inRuns(y, size);
  }

  // Only what the straight line through all points leaves over is bent.
  const slope = linearTrend(points)?.slope ?? 0;
  const total = x.length;
  const share = Number.isNaN(span) ? 0.5 : Math.min(1, Math.max(0, span));
  const near = Math.min(total, Math.max(3, Math.ceil(share * total)));
  let start = 0;
  return between(from, to, TREND_POINTS - 1).map((place) => {
    while (
      start + near < total &&
      (x[start + near] as number) - place < place - (x[start] as number)
    )
      start++;
    // A little wider than the farthest point, so that it counts for more than nothing. All points within
    // it count, also more than `near` of them: of several at one x none is better than the others.
    const reach =
      Math.max(place - (x[start] as number), (x[start + near - 1] as number) - place) * 1.001 ||
      Number.MIN_VALUE;
    let i = start;
    while (i > 0 && place - (x[i - 1] as number) < reach) i--;
    let w = 0;
    let wd = 0;
    let wdd = 0;
    let wy = 0;
    let wdy = 0;
    for (; i < total && (x[i] as number) - place < reach; i++) {
      const distance = ((x[i] as number) - place) / reach;
      const closeness = 1 - Math.abs(distance * distance * distance);
      const weight = closeness * closeness * closeness;
      const rest = (y[i] as number) - slope * distance * reach;
      w += weight;
      wd += weight * distance;
      wdd += weight * distance * distance;
      wy += weight * rest;
      wdy += weight * distance * rest;
    }
    const spread = w * wdd - wd * wd;
    // Points at one x have no direction, only a mean. Those close together have one, but it says little
    // about a place far from them. Evenly spread points never lie further off than 1.6 of their deviations.
    if (!(spread > 1e-12 * w * wdd)) return { x: place, y: wy / w };
    const trust = Math.min(1, (2 * Math.sqrt(spread)) / Math.abs(wd));
    return { x: place, y: wy / w - (trust * (wd / w) * (w * wdy - wd * wy)) / spread };
  });
}

/** A number of rows: whole, and at least 1. */
export function windowSize(size: number): number {
  return size >= 1 ? Math.floor(size) : 1;
}

export interface MovingAverageOptions {
  /**
   * Each average stands in the middle of its window instead of at its end. An even window has one row more
   * before than after. Default false.
   */
  centered?: boolean | undefined;
}

/**
 * The mean of each row and the `size - 1` before it. One entry for each row, `null` until the window is
 * full. A missing value is `null` at its row, and the window reaches back to the values before it.
 */
export function movingAverage(
  values: ChartValues,
  size: number,
  { centered = false }: MovingAverageOptions = {},
): (number | null)[] {
  const averages: (number | null)[] = new Array(values.length).fill(null);
  const rows: number[] = [];
  for (let i = 0; i < values.length; i++) if (isNumber(values[i])) rows.push(i);
  const length = windowSize(size);
  if (length > rows.length) return averages;
  const at = (i: number) => values[rows[i] as number] as number;

  // In blocks as long as the window, each window is the end of one block and the start of the next. So
  // nothing is ever taken off a running sum, which would leave the noise of a huge value behind.
  const ends = new Float64Array(rows.length);
  for (let i = rows.length - 1; i >= 0; i--) {
    const blockGoesOn = (i + 1) % length !== 0 && i + 1 < rows.length;
    ends[i] = at(i) + (blockGoesOn ? (ends[i + 1] as number) : 0);
  }
  const after = centered ? Math.floor((length - 1) / 2) : 0;
  let sum = 0;
  for (let i = 0; i < rows.length; i++) {
    sum = i % length === 0 ? at(i) : sum + at(i);
    if (i < length - 1) continue;
    const window = (i + 1) % length === 0 ? sum : (ends[i - length + 1] as number) + sum;
    averages[rows[i - after] as number] = window / length;
  }
  return averages;
}

/** The sum of each row and all before it. A missing value is `null` at its row and adds nothing. */
export function cumulative(values: ChartValues): (number | null)[] {
  let sum = 0;
  return Array.from(values, (value) => {
    if (!isNumber(value)) return null;
    sum += value;
    return sum;
  });
}

/**
 * For each distinct value `x`, in ascending order, the share `y` of all values that are at or below it.
 * Nothing is smoothed: draw it in steps. The last share is exactly 1.
 */
export function cumulativeShare(values: ChartValues): { x: number; y: number }[] {
  const kept = sorted(values);
  const shares: { x: number; y: number }[] = [];
  kept.forEach((x, i) => {
    if (x !== kept[i + 1]) shares.push({ x, y: (i + 1) / kept.length });
  });
  return shares;
}
