import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type Bin,
  bins,
  cumulative,
  cumulativeShare,
  density,
  densityBandwidth,
  linearTrend,
  movingAverage,
  percentile,
  quartiles,
  smoothTrend,
} from "./chart-stats.js";

/** Values that look random and are the same on every run. */
function scattered(count: number, seed = 1): number[] {
  let state = seed;
  return Array.from({ length: count }, () => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) & 0x7fffffff;
    return state / 0x7fffffff;
  });
}

/** Values in the shape of a bell around 0, the sum of twelve even ones. */
const bell = (count: number, seed = 1) =>
  Array.from({ length: count }, (_, i) =>
    scattered(12, seed + i * 7_919).reduce((sum, value) => sum + value, -6),
  );

/** The shortest of three runs in milliseconds, so that a busy machine doesn't decide. */
function fastest(run: () => unknown): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 3; i++) {
    const start = performance.now();
    run();
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

const missing = [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
const total = (counted: readonly Bin[]) => counted.reduce((sum, bin) => sum + bin.count, 0);
const edgesOf = (counted: readonly Bin[]) => [
  ...counted.slice(0, 1).map((bin) => bin.from),
  ...counted.map((bin) => bin.to),
];
const area = (curve: readonly { x: number; y: number }[]) =>
  curve.slice(1).reduce((sum, point, i) => {
    const before = curve[i] as { x: number; y: number };
    return sum + ((point.x - before.x) * (point.y + before.y)) / 2;
  }, 0);

describe("bins", () => {
  it("counts every finite value once, at every size and place", () => {
    for (const [seed, count] of [3, 10, 57, 400, 3_000].entries()) {
      for (const scale of [1e-300, 1e-9, 0.1, 1, 37, 1e6, 1e15, 1e300]) {
        for (const shift of [0, -0.5, 12]) {
          const values = scattered(count, seed + 1).map((value) => (value + shift) * scale);
          for (const options of [{}, { count: 7 }, { width: scale / 9 }]) {
            const counted = bins([...values, ...missing], options);
            const context = JSON.stringify({ count, scale, shift, options });
            expect(total(counted), context).toBe(count);
            expect(counted.length, context).toBeLessThanOrEqual(200);
            for (const { from, to } of counted) expect(from, context).toBeLessThan(to);
          }
        }
      }
    }
  });

  it("puts a value on an edge into the next bin, and the largest into the last", () => {
    expect(bins([0, 10, 10, 20, 30], { width: 10 })).toEqual([
      { from: 0, to: 10, count: 1 },
      { from: 10, to: 20, count: 2 },
      { from: 20, to: 30, count: 2 },
    ]);
    // 0.3 / 0.1 is 2.9999999999999996 in a computer.
    expect(bins([0.1, 0.2, 0.3, 0.4], { width: 0.1 }).map((bin) => bin.count)).toEqual([1, 1, 2]);
  });

  it("has round edges by itself, and about as many bins as asked", () => {
    const values = scattered(500).map((value) => 13.7 + value * 71.2);
    expect(edgesOf(bins(values))).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
    expect(edgesOf(bins(values, { count: 4 }))).toEqual([0, 20, 40, 60, 80, 100]);
    expect(edgesOf(bins([0.12, 0.31, 0.58], { count: 5 }))).toEqual([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
  });

  it("gives each whole number a bin of its own while there are twenty or fewer", () => {
    expect(bins([1, 2, 2, 5])).toEqual([
      { from: 0.5, to: 1.5, count: 1 },
      { from: 1.5, to: 2.5, count: 2 },
      { from: 2.5, to: 3.5, count: 0 },
      { from: 3.5, to: 4.5, count: 0 },
      { from: 4.5, to: 5.5, count: 1 },
    ]);
    expect(edgesOf(bins([4, 4, 5], { min: 1, max: 5 }))).toEqual([0.5, 1.5, 2.5, 3.5, 4.5, 5.5]);
    expect(bins([1, 20])).toHaveLength(20);
    expect(bins([1, 21]).length).toBeLessThan(20);
  });

  it("gives them one each also when asked for as many bins, or for a width of 1", () => {
    // With the edges on the numbers, 4 and 5 would share the last bin.
    const stars = [1, 2, 3, 3, 4, 4, 4, 5, 5];
    for (const options of [{ count: 5 }, { width: 1 }, { min: 1, max: 5, width: 1 }]) {
      const counted = bins(stars, options);
      expect(counted.map((bin) => bin.count)).toEqual([1, 1, 2, 3, 2]);
      expect(counted[0]).toMatchObject({ from: 0.5, to: 1.5 });
    }
    const ages = Array.from({ length: 60_000 }, (_, i) => 18 + (i % 60));
    expect(new Set(bins(ages, { width: 1 }).map((bin) => bin.count))).toEqual(new Set([1_000]));
  });

  it("keeps whole steps for whole numbers between two limits, too", () => {
    // 47 years in nine equal parts of 5.2 would hold six ages, then five, with edges nobody can read.
    const ages = Array.from({ length: 480 }, (_, i) => 18 + (i % 48));
    const counted = bins(ages, { min: 18, max: 65 });
    expect(edgesOf(counted)).toEqual([18, 28, 38, 48, 58, 65]);
    expect(counted.map((bin) => bin.count)).toEqual([100, 100, 100, 100, 80]);
    expect(bins(ages, { min: 18, max: 65, count: 4 })).toHaveLength(4);
  });

  it("holds as many whole numbers in one bin as in the next", () => {
    // A width of 2.5 would hold three, then two, and draw a comb from an even spread.
    const counted = bins(
      Array.from({ length: 600 }, (_, i) => i % 60),
      { count: 24 },
    );
    expect(new Set(counted.map((bin) => bin.count))).toEqual(new Set([50]));
  });

  it("starts at min, ends at max, and leaves out what lies beyond", () => {
    expect(bins([-3, 5, 12, 26, 99], { min: 5, width: 10 }).map((bin) => bin.from)).toEqual([
      5, 15, 25, 35, 45, 55, 65, 75, 85, 95,
    ]);
    expect(edgesOf(bins([1, 26, 99], { max: 95, width: 40 }))).toEqual([-25, 15, 55, 95]);
    const both = bins([-1, 0, 33, 50, 100, 101], { min: 0, max: 100, count: 3 });
    expect(both).toHaveLength(3);
    expect(both[0]?.from).toBe(0);
    expect(both[2]?.to).toBe(100);
    expect(total(both)).toBe(4);
    // The last one is cut, because nothing from 100 to 120 was counted.
    expect(edgesOf(bins([1, 95, 110], { min: 0, max: 100, width: 30 }))).toEqual([
      0, 30, 60, 90, 100,
    ]);
  });

  it("counts groups and given ranges by the same edges, also when a group is empty", () => {
    expect(bins([5, 1, 10, 11, -1], { edges: [0, 5, 10] })).toEqual([
      { from: 0, to: 5, count: 1 },
      { from: 5, to: 10, count: 2 },
    ]);
    expect(bins([], { edges: [10, 0, 5, 5, Number.NaN] })).toEqual([
      { from: 0, to: 5, count: 0 },
      { from: 5, to: 10, count: 0 },
    ]);
    expect(bins([1], { edges: [1] })).toEqual([]);
  });

  it("takes the bins of all values for each of its groups", () => {
    const groups = [scattered(80), scattered(50, 4).map((value) => value + 2)];
    const all = bins(groups.flat());
    const each = groups.map((group) => bins(group, { edges: all }));
    for (const counted of each) expect(edgesOf(counted)).toEqual(edgesOf(all));
    expect(all.map((bin) => bin.count)).toEqual(
      all.map((_, i) => each.reduce((sum, counted) => sum + (counted[i]?.count ?? 0), 0)),
    );
    // @ts-expect-error Either ends or bins.
    bins([1], { edges: [0, { from: 0, to: 1, count: 0 }] });
  });

  it("keeps to a limit exactly, also with one value on it", () => {
    expect(bins([0.37], { min: 0.37 })).toEqual([{ from: 0.37, to: 0.42, count: 1 }]);
    expect(bins([6.5], { max: 6.5, width: 2 })).toEqual([{ from: 4.5, to: 6.5, count: 1 }]);
    const min = 0.030518956849351537;
    expect(bins([0.1, 0.9], { min, width: 0.1 })[0]?.from).toBe(min);
  });

  it("gives one bin for one distinct value, and none for none", () => {
    expect(bins([3.7, 3.7])).toEqual([{ from: 3.5, to: 4, count: 2 }]);
    expect(bins([7])).toEqual([{ from: 6.5, to: 7.5, count: 1 }]);
    expect(bins([0.25], { count: 5 })).toHaveLength(1);
    expect(bins([-1e300])).toMatchObject([{ count: 1 }]);
    // Even of a width that is lost in the last digit of the value.
    for (const limit of [{}, { min: -1_000_001 }, { max: -1_000_001 }])
      expect(bins([-1_000_001], { ...limit, width: 1e-9 })).toMatchObject([{ count: 1 }]);
    // The smallest number there is: half of the way to it is 0 again.
    const smallest = { count: 2, min: 0, max: 5e-324 };
    expect(bins([5e-324], smallest)).toEqual([{ from: 0, to: 5e-324, count: 1 }]);
    expect(bins([])).toEqual([]);
    expect(bins(missing)).toEqual([]);
    expect(bins([1, 2], { min: 5 })).toEqual([]);
    expect(bins([1, 2], { min: 2, max: 1 })).toEqual([]);
  });

  it("chooses for itself when a number makes no sense", () => {
    const values = scattered(50);
    for (const count of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(bins(values, { count })).toEqual(bins(values));
      expect(bins(values, { width: count })).toEqual(bins(values));
    }
    expect(bins(values, { min: Number.NaN })).toEqual(bins(values));
  });

  it("still tells values apart when nearly all are the same", () => {
    const counted = bins([...new Array(50).fill(0), 0.4, 100.5]);
    expect(counted.length).toBeGreaterThan(3);
    expect(total(counted)).toBe(52);
  });

  it("takes a number of bins or their width, not both", () => {
    // @ts-expect-error Two answers to one question.
    bins([1], { count: 3, width: 2 });
    // @ts-expect-error Edges say it all.
    bins([1], { edges: [0, 1], min: 0 });
    // @ts-expect-error Text isn't a value.
    bins(["1"]);
    expectTypeOf(bins).returns.toEqualTypeOf<{ from: number; to: number; count: number }[]>();
  });
});

describe("percentile", () => {
  it("matches hand-worked cases", () => {
    const hundredAndOne = Array.from({ length: 101 }, (_, i) => 100 - i);
    expect(percentile(hundredAndOne, 95)).toBe(95);
    expect(percentile([10, 20, 30, 40, 50], 95)).toBe(48);
    expect(percentile([10, 20], 50)).toBe(15);
    expect(percentile([3, 1, 2], 0)).toBe(1);
    expect(percentile([3, 1, 2], 100)).toBe(3);
  });

  it("holds the percent between 0 and 100, and has none of nothing", () => {
    expect(percentile([1, 2], 140)).toBe(2);
    expect(percentile([1, 2], -1)).toBe(1);
    expect(percentile([1, 2], Number.NaN)).toBeNull();
    expect(percentile(missing, 50)).toBeNull();
  });
});

describe("quartiles", () => {
  it.each([
    [[4], 4, 4, 4],
    [[1, 2], 1.25, 1.5, 1.75],
    [[1, 2, 3], 1.5, 2, 2.5],
    [[1, 2, 3, 4], 1.75, 2.5, 3.25],
    [[1, 2, 3, 4, 5], 2, 3, 4],
    [[1, 2, 3, 4, 5, 6], 2.25, 3.5, 4.75],
    [[1, 2, 3, 4, 5, 6, 7], 2.5, 4, 5.5],
    [[1, 2, 3, 4, 5, 6, 7, 8], 2.75, 4.5, 6.25],
  ])("of %j are %d, %d and %d", (values, q1, median, q3) => {
    expect(quartiles([...values].reverse())).toMatchObject({ q1, median, q3 });
  });

  it("ends the whiskers at the last values within one and a half boxes", () => {
    expect(quartiles([1, 2, 3, 4, 5, 6, 7, 30, -20])).toEqual({
      min: -20,
      q1: 2,
      median: 4,
      q3: 6,
      max: 30,
      low: 1,
      high: 7,
      outliers: [-20, 30],
      mean: 38 / 9,
      count: 9,
    });
    expect(quartiles([1, 2, 3, 4, 100], { whiskers: "range" })).toMatchObject({
      low: 1,
      high: 100,
      outliers: [],
    });
  });

  it("counts a value right on the limit as within, whatever the noise of its decimals", () => {
    // 0.6 + 1.5 × (0.6 - 0.34) is 0.99, and 0.9899999999999999 in a computer.
    const values = [0.09, 0.1, 0.29, 0.34, 0.41, 0.43, 0.5, 0.53, 0.6, 0.6, 0.96, 0.99, 0.99];
    expect(quartiles(values)).toMatchObject({ high: 0.99, outliers: [] });
    expect(quartiles([...values.slice(0, -2), 0.991, 0.991])?.outliers).toEqual([0.991, 0.991]);
  });

  it("keeps its numbers in order, also when no value lies between box and limit", () => {
    // The box starts at 7.75 and the lowest value within reach is 10.
    expect(quartiles([1, 10, 10.1, 10.2])).toMatchObject({ q1: 7.75, low: 7.75, outliers: [1] });
    for (let seed = 1; seed < 300; seed++) {
      const box = quartiles(scattered(1 + (seed % 9), seed).map((value) => value ** 9));
      if (!box) throw new Error("no box");
      const { min, low, q1, median, q3, high, max } = box;
      const numbers = [min, low, q1, median, q3, high, max];
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    }
  });

  it("is plain for equal values and null for none", () => {
    expect(quartiles([0.1, 0.1, 0.1, null])).toEqual({
      min: 0.1,
      q1: 0.1,
      median: 0.1,
      q3: 0.1,
      max: 0.1,
      low: 0.1,
      high: 0.1,
      outliers: [],
      mean: 0.1,
      count: 3,
    });
    expect(quartiles([])).toBeNull();
    expect(quartiles(missing)).toBeNull();
    expect(quartiles([-0])).toMatchObject({ min: 0 });
  });

  it("leaves the values as they were", () => {
    const values = Object.freeze([3, 1, 2]);
    quartiles(values);
    expect(values).toEqual([3, 1, 2]);
  });

  it("makes nobody forget that there may be no values", () => {
    // @ts-expect-error It may be null.
    const read = () => quartiles([1]).median;
    expect(read()).toBe(1);
    // @ts-expect-error There are two kinds.
    quartiles([1], { whiskers: "minmax" });
  });
});

describe("density", () => {
  it("has an area of 1 within 1%", () => {
    for (const scale of [1e-200, 0.001, 1, 5e6, 1e200]) {
      for (const values of [bell(300), scattered(40), scattered(500).map((v) => v ** 6), [1, 2]]) {
        const curve = density(values.map((value) => value * scale));
        expect(area(curve), `${values.length} at ${scale}`).toBeCloseTo(1, 1);
        expect(Math.abs(area(curve) - 1)).toBeLessThan(0.01);
      }
    }
  });

  it("is what the formula says, value by value", () => {
    const values = bell(3_000);
    const width = densityBandwidth(values) as number;
    for (const { x, y } of density(values, { points: 20 })) {
      const exact =
        values.reduce((sum, value) => sum + Math.exp(-(((x - value) / width) ** 2) / 2), 0) /
        (values.length * width * Math.sqrt(2 * Math.PI));
      expect(Math.abs(y - exact)).toBeLessThan(1e-4);
    }
  });

  it("stops at hard limits and keeps its area", () => {
    const waits = scattered(400).map((value) => value ** 4 * 30);
    const curve = density(waits, { min: 0 });
    expect(curve[0]?.x).toBe(0);
    expect(Math.abs(area(curve) - 1)).toBeLessThan(0.01);
    const shares = density([...scattered(200), 1.2, -4], { min: 0, max: 1 });
    expect([shares[0]?.x, shares.at(-1)?.x]).toEqual([0, 1]);
    expect(Math.abs(area(shares) - 1)).toBeLessThan(0.01);
    const wide = density([0.2, 0.4], { min: 0, max: 1, bandwidth: 1e9 });
    expect(Math.abs(area(wide) - 1)).toBeLessThan(0.01);
  });

  it("is drawn from and to where it is asked, without a change to its heights", () => {
    const values = bell(50);
    const curve = density(values, { from: -1, to: 1, points: 3 });
    expect(curve.map((point) => point.x)).toEqual([-1, 0, 1]);
    expect(density(values, { from: 0, to: 2, points: 2 })[0]).toEqual(curve[1]);
    expect(density(values, { min: 0, from: -5, to: 1 })[0]?.x).toBe(0);
  });

  it("gives a curve without NaN for one value and for equal ones", () => {
    for (const values of [[5], [0, 0, 0], [0.1, 0.1, 0.1], [-1e300], [1e-300]]) {
      const curve = density(values);
      expect(curve.length).toBeGreaterThan(10);
      expect(curve.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
      expect(Math.abs(area(curve) - 1)).toBeLessThan(0.01);
    }
  });

  it("is empty where there is nothing to draw", () => {
    expect(density([])).toEqual([]);
    expect(density(missing)).toEqual([]);
    expect(density([1, 2], { min: 3 })).toEqual([]);
    expect(density([1, 1], { min: 1, max: 1 })).toEqual([]);
    expect(density([1, 2], { from: 2, to: 2 })).toEqual([]);
    expect(densityBandwidth([])).toBeUndefined();
  });

  it("takes one width for several groups", () => {
    const width = densityBandwidth([...bell(80), ...bell(80, 99)]);
    expect(density(bell(80), { bandwidth: width })).not.toEqual(density(bell(80)));
    // Silverman: 0.9 × the smaller of the deviation and the box ÷ 1.34, × n^-0.2. Here the box: 2 / 1.34.
    expect(densityBandwidth([1, 2, 3, 4, 5])).toBeCloseTo((0.9 * 2 * 5 ** -0.2) / 1.34, 10);
  });
});

describe("linearTrend", () => {
  it("recovers a known line", () => {
    const line = linearTrend([4, 1, 9, -3].map((x) => ({ x, y: 2.5 * x - 7 })));
    expect(line?.slope).toBeCloseTo(2.5, 12);
    expect(line?.intercept).toBeCloseTo(-7, 12);
    expect(line?.r2).toBeCloseTo(1, 12);
    expect(line?.count).toBe(4);
  });

  it("matches a hand-worked case, and skips a pair with a hole", () => {
    // Means 2 and 3, sums 2, 3 and 6: 3 / 2, and 9 / 12.
    const points = [
      { x: 1, y: 2 },
      { x: 2, y: null },
      { x: 2, y: 2 },
      { x: undefined, y: 90 },
      { x: 3, y: 5 },
    ];
    const line = linearTrend(points);
    expect(line?.slope).toBeCloseTo(1.5, 12);
    expect(line?.intercept).toBeCloseTo(0, 12);
    expect(line?.r2).toBeCloseTo(0.75, 12);
    expect(line?.count).toBe(3);
  });

  it("stays exact on a time axis and at any size", () => {
    const start = 1_766_534_400_000;
    const line = linearTrend(
      Array.from({ length: 30 }, (_, i) => ({ x: start + i * 86_400_000, y: 5 + i })),
    );
    if (!line) throw new Error("no line");
    expect(line.slope * (start + 29 * 86_400_000) + line.intercept).toBeCloseTo(34, 5);
    for (const scale of [1e-200, 1e200]) {
      const scaled = linearTrend([0, 1, 2].map((x) => ({ x, y: x * scale })));
      expect((scaled?.slope ?? 0) / scale).toBeCloseTo(1, 12);
      expect(scaled?.r2).toBeCloseTo(1, 12);
    }
  });

  it("explains nothing when all values are equal, and is null without a direction", () => {
    expect(linearTrend([0, 1, 5].map((x) => ({ x, y: 0.1 })))).toEqual({
      slope: 0,
      intercept: 0.1,
      r2: 0,
      count: 3,
    });
    expect(linearTrend([])).toBeNull();
    expect(linearTrend([{ x: 1, y: 1 }])).toBeNull();
    expect(linearTrend([0.1, 0.1, 0.1].map((x, y) => ({ x, y })))).toBeNull();
  });
});

describe("smoothTrend", () => {
  it("follows a straight line exactly, in any order of the points", () => {
    const curve = smoothTrend([7, 0, 3, 1, 10, 4].map((x) => ({ x, y: 3 - 2 * x })));
    expect([curve[0]?.x, curve.at(-1)?.x]).toEqual([0, 10]);
    for (const { x, y } of curve) expect(y).toBeCloseTo(3 - 2 * x, 6);
  });

  it("follows a bend closer with a smaller span", () => {
    const wave = Array.from({ length: 200 }, (_, i) => ({ x: i, y: Math.sin(i / 15) }));
    const error = (span: number) =>
      Math.max(...smoothTrend(wave, span).map(({ x, y }) => Math.abs(y - Math.sin(x / 15))));
    expect(error(0.1)).toBeLessThan(0.05);
    expect(error(0.1)).toBeLessThan(error(0.5));
    expect(smoothTrend(wave, Number.NaN)).toEqual(smoothTrend(wave));
    expect(smoothTrend(wave, 9)).toEqual(smoothTrend(wave, 1));
  });

  it("draws the same line from very many points as from a few of them", () => {
    const wave = (count: number) =>
      Array.from({ length: count }, (_, i) => ({ x: i / count, y: Math.sin((i / count) * 9) }));
    const few = smoothTrend(wave(2_000), 0.2);
    smoothTrend(wave(50_001), 0.2).forEach(({ y }, i) => {
      expect(Math.abs(y - (few[i]?.y ?? 0))).toBeLessThan(0.005);
    });
  });

  it("never runs far off where points are few or stand in groups", () => {
    // Two points close together give a steep line, which says nothing about a place far from both.
    for (let seed = 1; seed < 400; seed++) {
      const count = 3 + (seed % 12);
      const ys = scattered(count, seed + 5_000);
      const points = scattered(count, seed).map((x, i) => ({
        x: x ** (1 + (seed % 4)) * 100,
        y: ys[i] as number,
      }));
      const [low, high] = [Math.min(...ys), Math.max(...ys)];
      for (const { y } of smoothTrend(points, seed % 2 ? 0.5 : 0.2)) {
        expect(y).toBeGreaterThan(low - (high - low));
        expect(y).toBeLessThan(high + (high - low));
      }
    }
  });

  it("counts all points at one x, whichever row they stand in", () => {
    const rows = [1, 2, 3, 3, 3, 3, 3, 3, 3, 4].map((x, i) => ({ x, y: (i * 7) % 10 }));
    const curve = smoothTrend(rows, 0.3);
    smoothTrend([...rows].reverse(), 0.3).forEach(({ y }, i) => {
      expect(y).toBeCloseTo(curve[i]?.y as number, 9);
    });
  });

  it("is plain for few points, one place and none", () => {
    for (const { x, y } of smoothTrend([
      { x: 1, y: 10 },
      { x: 3, y: 30 },
    ])) {
      expect(y).toBeCloseTo(x * 10, 5);
    }
    expect(
      smoothTrend([
        { x: 2, y: 1 },
        { x: 2, y: 3 },
        { x: 2, y: null },
      ]),
    ).toEqual([{ x: 2, y: 2 }]);
    expect(smoothTrend([])).toEqual([]);
    const crowded = smoothTrend([0, 0, 0, 0, 0, 0, 1].map((x, y) => ({ x, y })));
    expect(crowded.every(({ y }) => Number.isFinite(y))).toBe(true);
  });
});

describe("movingAverage", () => {
  it("starts once it has a full window", () => {
    expect(movingAverage([1, 2, 3, 4, 8], 3)).toEqual([null, null, 2, 3, 5]);
    expect(movingAverage([1, 2, 3], 1)).toEqual([1, 2, 3]);
    expect(movingAverage([1, 2, 3], 4)).toEqual([null, null, null]);
    expect(movingAverage([], 3)).toEqual([]);
  });

  it("stands in the middle of its window when centred", () => {
    expect(movingAverage([1, 2, 3, 4, 8], 3, { centered: true })).toEqual([null, 2, 3, 5, null]);
    // One more before than after.
    expect(movingAverage([1, 2, 3, 6], 4, { centered: true })).toEqual([null, null, 3, null]);
  });

  it("goes on after a missing value with the values there are", () => {
    expect(movingAverage([1, null, 3, Number.NaN, 5, 7], 2)).toEqual([null, null, 2, null, 4, 6]);
    const holes: number[] = [1];
    holes[2] = 3;
    expect(movingAverage(holes, 2)).toEqual([null, null, 2]);
  });

  it("carries no noise from a huge value to the rows after it", () => {
    expect(movingAverage([1e16, 1, 2, 3, 4, 5], 2).slice(2)).toEqual([1.5, 2.5, 3.5, 4.5]);
  });

  it("counts a size below 1 as 1", () => {
    for (const size of [0, -2, Number.NaN]) expect(movingAverage([1, 2], size)).toEqual([1, 2]);
    expect(movingAverage([1, 2, 3], 2.9)).toEqual([null, 1.5, 2.5]);
    expect(movingAverage([1, 2], Number.POSITIVE_INFINITY)).toEqual([null, null]);
  });
});

describe("cumulative and cumulativeShare", () => {
  it("adds up from row to row, over holes", () => {
    expect(cumulative([1, 2, null, -4, Number.NaN, 5])).toEqual([1, 3, null, -1, null, 4]);
    expect(cumulative([])).toEqual([]);
  });

  it("gives the share of values at or below each, up to exactly 1", () => {
    expect(cumulativeShare([3, 1, 1, null, 9])).toEqual([
      { x: 1, y: 0.5 },
      { x: 3, y: 0.75 },
      { x: 9, y: 1 },
    ]);
    for (const count of [3, 7, 49, 1_001]) {
      expect(cumulativeShare(scattered(count)).at(-1)?.y).toBe(1);
    }
    expect(cumulativeShare(missing)).toEqual([]);
  });
});

it("works through 100,000 rows without a pause that anybody sees", () => {
  // A few milliseconds each on a quiet machine. The limit is wide, and still far below what n² would take.
  const values = scattered(100_000).map((value) => value * 500);
  const points = values.map((y, x) => ({ x, y }));
  for (const [name, run] of Object.entries({
    bins: () => bins(values),
    quartiles: () => quartiles(values),
    percentile: () => percentile(values, 95),
    density: () => density(values, { min: 0 }),
    linearTrend: () => linearTrend(points),
    smoothTrend: () => smoothTrend(points),
    movingAverage: () => movingAverage(values, 20_000),
    cumulative: () => cumulative(values),
    cumulativeShare: () => cumulativeShare(values),
  })) {
    expect(fastest(run), name).toBeLessThan(400);
  }
});
