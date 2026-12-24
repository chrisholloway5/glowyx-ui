import { describe, expect, it } from "vitest";
import {
  averageConvergence,
  averagedCandles,
  exponentialAverage,
  priceBands,
  relativeStrength,
} from "./chart-indicators.js";

/** Prices that wander, the same on every run. */
function wandering(count: number): number[] {
  let state = 5;
  let price = 100;
  return Array.from({ length: count }, () => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) & 0x7fffffff;
    price *= 1 + (state / 0x7fffffff - 0.5) / 50;
    return price;
  });
}

const firstPlace = (entries: readonly unknown[]) => entries.findIndex((entry) => entry !== null);

/** `values` with holes put in after the third row, and the same holes taken out of the answer again. */
const holes = [null, undefined, Number.NaN];
const withHoles = (values: readonly number[]) => [
  ...values.slice(0, 3),
  ...holes,
  ...values.slice(3),
];
const withoutHoles = <T>(entries: readonly T[]) => {
  expect(entries.slice(3, 6)).toEqual([null, null, null]);
  return [...entries.slice(0, 3), ...entries.slice(6)];
};

describe("exponentialAverage", () => {
  it("begins with the plain mean of its first window", () => {
    // A weight of 2 / (3 + 1): half of the new value, half of the average so far.
    expect(exponentialAverage([1, 2, 3, 8, 5], 3)).toEqual([null, null, 2, 5, 5]);
  });

  it("goes on after a hole as if it weren't there", () => {
    const prices = wandering(20);
    expect(withoutHoles(exponentialAverage(withHoles(prices), 5))).toEqual(
      exponentialAverage(prices, 5),
    );
  });

  it("counts a size below 1 as 1, and has nothing for one over the rows", () => {
    for (const size of [0, -4, Number.NaN, 1]) {
      expect(exponentialAverage([3, 9, 4], size)).toEqual([3, 9, 4]);
    }
    expect(exponentialAverage([1, 2], 3)).toEqual([null, null]);
    expect(exponentialAverage([], 3)).toEqual([]);
  });
});

describe("priceBands", () => {
  it("lies as many standard deviations of the window beside its mean as asked", () => {
    // Mean 5, squares 9 1 1 1 0 0 4 16 = 32, over 8 is 4: a deviation of 2.
    const bands = priceBands([2, 4, 4, 4, 5, 5, 7, 9, 9], 8);
    expect(bands.slice(0, 7)).toEqual(new Array(7).fill(null));
    expect(bands[7]?.middle).toBe(5);
    expect(bands[7]?.low).toBeCloseTo(1, 12);
    expect(bands[7]?.high).toBeCloseTo(9, 12);
    expect(priceBands([2, 4, 4, 4, 5, 5, 7, 9], 8, 1)[7]?.high).toBeCloseTo(7, 12);
  });

  it("is what each window gives by itself, and starts at row 20 by default", () => {
    const prices = wandering(130);
    const bands = priceBands(prices);
    expect(firstPlace(bands)).toBe(19);
    for (let end = 19; end < 130; end++) {
      const window = prices.slice(end - 19, end + 1);
      const mean = window.reduce((sum, price) => sum + price, 0) / 20;
      const deviation = Math.sqrt(window.reduce((sum, price) => sum + (price - mean) ** 2, 0) / 20);
      expect(bands[end]?.middle).toBeCloseTo(mean, 9);
      expect(bands[end]?.high).toBeCloseTo(mean + 2 * deviation, 9);
    }
  });

  it("closes to a line for equal prices, and stays exact for large prices that hardly move", () => {
    expect(priceBands([7, 7, 7], 3)[2]).toEqual({ low: 7, middle: 7, high: 7 });
    const prices = [1e9, 1e9 + 0.01, 1e9, 1e9 + 0.01];
    expect((priceBands(prices, 2)[3]?.high ?? 0) - 1e9).toBeCloseTo(0.015, 5);
  });

  it("goes on after a hole, and never turns inside out", () => {
    const prices = wandering(40);
    expect(withoutHoles(priceBands(withHoles(prices), 6))).toEqual(priceBands(prices, 6));
    for (const width of [-2, Number.NaN]) {
      expect(priceBands([1, 3], 2, width)[1]).toEqual({ low: 2, middle: 2, high: 2 });
    }
  });
});

describe("relativeStrength", () => {
  it("matches a case worked by hand", () => {
    // Changes +2 -1 | +3 -2. Mean gain 1, loss 0.5: 66.7. Then 2 and 0.25: 88.9. Then 1 and 1.125: 47.1.
    const strength = relativeStrength([10, 12, 11, 14, 12], 2);
    expect(strength.slice(0, 2)).toEqual([null, null]);
    expect(strength[2]).toBeCloseTo(100 / 1.5, 10);
    expect(strength[3]).toBeCloseTo(200 / 2.25, 10);
    expect(strength[4]).toBeCloseTo(100 / 2.125, 10);
  });

  it("is 50 for equal prices, 100 for rises alone and 0 for falls alone", () => {
    expect(relativeStrength([5, 5, 5, 5], 2)).toEqual([null, null, 50, 50]);
    expect(relativeStrength([1, 2, 3], 2)).toEqual([null, null, 100]);
    // Not 100.00000000000001, which would lie outside an axis that ends at 100.
    for (let rise = 1; rise < 200; rise++) {
      expect(relativeStrength([0, rise / 7], 1)[1]).toBe(100);
    }
    expect(relativeStrength([3, 2, 1], 2)).toEqual([null, null, 0]);
  });

  it("needs one row more than its size, stays within 0 and 100, and goes on after a hole", () => {
    const prices = wandering(500);
    const strength = relativeStrength(prices);
    expect(firstPlace(strength)).toBe(14);
    for (const value of strength.slice(14)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
    expect(relativeStrength([1, 2], 2)).toEqual([null, null]);
    expect(withoutHoles(relativeStrength(withHoles(prices)))).toEqual(strength);
  });
});

describe("averageConvergence", () => {
  it("matches a case worked by hand", () => {
    // Fast (1) is the price itself, slow (3) runs 2, 5, 5. The signal (2) starts with the mean of two lines.
    expect(averageConvergence([1, 2, 3, 8, 5], 1, 3, 2)).toEqual([
      null,
      null,
      { line: 1, signal: null, gap: null },
      { line: 3, signal: 2, gap: 1 },
      { line: 0, signal: expect.closeTo(2 / 3, 12), gap: expect.closeTo(-2 / 3, 12) },
    ]);
  });

  it("starts at row 26, and its signal at row 34", () => {
    const entries = averageConvergence(wandering(60));
    expect(firstPlace(entries)).toBe(25);
    expect(entries.findIndex((entry) => typeof entry?.signal === "number")).toBe(33);
    expect(averageConvergence(wandering(20))).toEqual(new Array(20).fill(null));
  });

  it("goes on after a hole", () => {
    const prices = wandering(60);
    expect(withoutHoles(averageConvergence(withHoles(prices)))).toEqual(averageConvergence(prices));
  });
});

describe("averagedCandles", () => {
  const rows = [
    { open: 10, high: 14, low: 8, close: 12 },
    { open: 12, high: 13, low: 11, close: 12 },
  ];

  it("matches a case worked by hand", () => {
    // Close (10 + 14 + 8 + 12) / 4, open (10 + 12) / 2. Then close 12, open (11 + 11) / 2.
    expect(averagedCandles(rows)).toEqual([
      { open: 11, high: 14, low: 8, close: 11 },
      { open: 11, high: 13, low: 11, close: 12 },
    ]);
  });

  it("gives null for a row with a hole or with its high below its low, and goes on", () => {
    const [before, after] = rows as [(typeof rows)[0], (typeof rows)[0]];
    const broken = [
      { ...before, close: null },
      { ...before, open: Number.NaN },
      { ...before, high: 1 },
    ];
    const [one, two] = averagedCandles(rows);
    expect(averagedCandles([before, ...broken, after])).toEqual([one, null, null, null, two]);
    expect(averagedCandles([])).toEqual([]);
  });
});

it("works through 100,000 rows without a pause that anybody sees", () => {
  // A few milliseconds each on a quiet machine. The limit is wide, and still far below what n² would take.
  const prices = wandering(100_000);
  const rows = prices.map((price) => ({
    open: price,
    high: price + 1,
    low: price - 1,
    close: price,
  }));
  for (const [name, run] of Object.entries({
    exponentialAverage: () => exponentialAverage(prices, 20_000),
    priceBands: () => priceBands(prices, 20_000),
    relativeStrength: () => relativeStrength(prices, 20_000),
    averageConvergence: () => averageConvergence(prices, 12_000, 26_000, 9_000),
    averagedCandles: () => averagedCandles(rows),
  })) {
    const times = [0, 1, 2].map(() => {
      const start = performance.now();
      run();
      return performance.now() - start;
    });
    expect(Math.min(...times), name).toBeLessThan(400);
  }
});
