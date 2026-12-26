import { describe, expect, expectTypeOf, it } from "vitest";
import { type ChartScale, type IndexScale, indexScale, valueScale } from "./chart-scales.js";
import { readTime } from "./chart-time.js";
import {
  indexAt,
  labelledIndices,
  niceTicks,
  serverStride,
  xPercent,
  yPercent,
} from "./chart-utils.js";

/** A small seeded generator, so the random rows are the same on every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const times = (...texts: string[]) => texts.map((text) => readTime(text) as number);

function expectSound(scale: ChartScale, context: string) {
  const [low, high] = scale.domain;
  expect(Number.isFinite(low) && Number.isFinite(high), context).toBe(true);
  expect(low, context).toBeLessThan(high);
  expect(scale.at(low), context).toBe(0);
  expect(scale.at(high), context).toBe(100);
  scale.ticks.forEach((tick, i) => {
    expect(tick, context).toBeGreaterThanOrEqual(low);
    expect(tick, context).toBeLessThanOrEqual(high);
    if (i > 0) expect(tick, context).toBeGreaterThan(scale.ticks[i - 1] as number);
  });
}

describe("rows with a length of their own", () => {
  const edges = [0, 5, 10, 20, 40, 80];
  const extents = edges.slice(1).map((to, i) => [edges[i] as number, to] as const);
  const bins = indexScale<"number">(
    extents.map(() => null),
    { kind: "number", mode: "band", extents, ticks: 4 },
  );

  it("runs from the first edge to the last, with each row on its own stretch", () => {
    expect(bins.domain).toEqual([0, 80]);
    expect(extents.map((_, row) => bins.extent(row))).toEqual([
      { from: 0, to: 6.25 },
      { from: 6.25, to: 12.5 },
      { from: 12.5, to: 25 },
      { from: 25, to: 50 },
      { from: 50, to: 100 },
    ]);
    expect(bins.values[4]).toBe(60);
    expect(bins.ticks).toEqual([0, 20, 40, 60, 80]);
    expect(bins.band).toBe(6.25);
  });

  it("means the row that a place lies in, and in a hole the one whose edge is nearer", () => {
    // 42.5 of 80 lies in the last bin, whose middle is further away than that of the one before.
    expect(bins.nearest((42.5 / 80) * 100)).toBe(4);
    expect(bins.nearest(50)).toBe(4);
    expect(bins.nearest(0)).toBe(0);
    expect(bins.nearest(140)).toBe(4);
    const apart = indexScale<"number">([null, null, null], {
      kind: "number",
      mode: "band",
      extents: [[0, 10], null, [30, 100]],
    });
    expect([15, 25].map((at) => apart.nearest(at))).toEqual([0, 2]);
    expect(apart.values[1]).toBeNull();
  });

  it("shows part of them, and keeps to those in sight", () => {
    const part = indexScale<"number">(
      extents.map(() => null),
      { kind: "number", mode: "band", extents, range: [20, 80] },
    );
    expect(part.extent(3)).toEqual({ from: 0, to: expect.closeTo(33.333, 2) });
    expect(part.nearest(0)).toBe(3);
  });

  it("gives labels the room that each asks for", () => {
    const lanes = indexScale(["a", "b", "c"], { mode: "band", sizes: [1, 2, 1] });
    expect([0, 1, 2].map((row) => lanes.extent(row))).toEqual([
      { from: 0, to: 25 },
      { from: 25, to: 75 },
      { from: 75, to: 100 },
    ]);
    expect([10, 26, 74, 76, 100].map((at) => lanes.nearest(at))).toEqual([0, 1, 1, 2, 2]);
    expect(lanes.at(1)).toBe(50);
    expect(lanes.invert(50)).toBe(1);
    expect(lanes.band).toBe(25);
    const even = indexScale(["a", "b", "c"], { mode: "band", sizes: [3, 3, 3], range: [1, 2] });
    const plain = indexScale(["a", "b", "c"], { mode: "band", range: [1, 2] });
    expect(even.at(1)).toBeCloseTo(plain.at(1), 9);
    expect(even.band).toBeCloseTo(plain.band, 9);
  });

  it("begins and ends a row without a length at its band, or at its point", () => {
    expect(indexScale(["a", "b"], { mode: "band" }).extent(1)).toEqual({ from: 50, to: 100 });
    expect(indexScale(["a", "b"], { mode: "point" }).extent(1)).toEqual({ from: 100, to: 100 });
  });
});

describe("a value axis of times", () => {
  it("goes from the first to the last without a zero, with ticks on the calendar", () => {
    const [from, to] = times("2026-03-02", "2026-03-30") as [number, number];
    const scale = valueScale([from, null, to], { kind: "time", baseline: "zero" });
    expect(scale.domain).toEqual([from, to]);
    expect(scale.unit).toBe("week");
    expect(scale.ticks.length).toBeGreaterThan(2);
    expectSound(scale, "times");
    const one = valueScale([from], { kind: "time" });
    expect(one.at(from)).toBe(50);
    expect(valueScale([from, to], { kind: "time", max: to + DAY }).domain).toEqual([
      from,
      to + DAY,
    ]);
    expectSound(valueScale([], { kind: "time" }), "none");
  });
});

describe("valueScale", () => {
  it("is niceTicks and yPercent to the last bit for a thousand ranges that start at zero", () => {
    const random = seeded(3);
    for (let i = 0; i < 1_000; i++) {
      const values = [random() - 0.5, random() - 0.5].map(
        (value) => value * 10 ** Math.floor(random() * 24 - 10),
      ) as [number, number];
      const ticks = niceTicks(Math.min(...values), Math.max(...values));
      const scale = valueScale(values);
      expect(scale.ticks).toEqual(ticks);
      const [low, high] = [ticks[0] as number, ticks[ticks.length - 1] as number];
      expect(scale.domain).toEqual([low, high]);
      for (const value of values) {
        expect(scale.at(value)).toBeCloseTo(100 - yPercent(value, low, high), 9);
      }
    }
  });

  it("follows the number of ticks asked for", () => {
    expect(valueScale([0, 100], { ticks: 2 }).ticks).toEqual([0, 50, 100]);
    expect(valueScale([0, 100], { ticks: 5 }).ticks).toEqual([0, 20, 40, 60, 80, 100]);
    expect(valueScale([0, 100], { ticks: Number.NaN }).ticks).toEqual(valueScale([0, 100]).ticks);
    expect(valueScale([0, 100], { ticks: 1e9 }).ticks.length).toBeLessThan(100);
  });

  it("leaves zero out on request, and rounds outward", () => {
    expect(valueScale([102, 118], { baseline: "data" })).toMatchObject({
      domain: [100, 120],
      ticks: [100, 105, 110, 115, 120],
    });
  });

  it("never pads past zero what doesn't cross it", () => {
    expect(valueScale([1, 100], { baseline: "data" }).domain[0]).toBe(0);
    expect(valueScale([-100, -1], { baseline: "data" }).domain[1]).toBe(0);
  });

  it("keeps min and max exactly, with the ticks inside them", () => {
    const both = valueScale([5, 50], { min: 3, max: 97 });
    expect(both.domain).toEqual([3, 97]);
    expect(both.ticks).toEqual([25, 50, 75]);
    expect(valueScale([5, 50], { min: 97, max: 3 })).toMatchObject({ domain: [3, 97] });
    const low = valueScale([5, 50], { min: 3 });
    expect(low.domain).toEqual([3, 60]);
    expect(low.ticks).toEqual([20, 40, 60]);
    expect(valueScale([5, 50], { max: 97 }).domain).toEqual([0, 97]);
    expect(valueScale([], { min: 3, max: 97 }).domain).toEqual([3, 97]);
    expect(valueScale([5, 50], { min: Number.NaN }).domain).toEqual(valueScale([5, 50]).domain);
  });

  it("has two ticks at least, so that an axis can tell its step, also between given ends", () => {
    expect(valueScale([], { min: 12, max: 28, ticks: 3 }).ticks).toEqual([15, 20, 25]);
    expect(valueScale([], { min: 3, max: 97, ticks: 1 }).ticks).toEqual([25, 50, 75]);
    const random = seeded(11);
    for (let i = 0; i < 2_000; i++) {
      const size = 10 ** Math.floor(random() * 20 - 10);
      const min = (random() - (i % 2)) * size;
      const max = min + random() * size;
      const ticks = 1 + (i % 7);
      for (const kind of ["linear", "log", "symlog"] as const) {
        for (const ends of [{ min, max }, { min }, { max }]) {
          const scale = valueScale([min, max], { kind, ticks, ...ends });
          const context = `${JSON.stringify(ends)} ${kind} ${ticks}: ${scale.ticks}`;
          expect(scale.ticks.length, context).toBeGreaterThanOrEqual(2);
          expect(scale.ticks.length, context).toBeLessThanOrEqual(Math.max(4, 2 * ticks + 1));
        }
      }
    }
  });

  it("skips powers until few enough are left on a symlog scale", () => {
    const { ticks } = valueScale([344_530_702_716], { kind: "symlog", ticks: 3 });
    expect(ticks.length).toBeLessThanOrEqual(7);
    expect(ticks.slice(0, 2)).toEqual([0, 1]);
  });

  it("has a range where an end leaves none", () => {
    expect(valueScale([5, 50], { min: 100 }).domain[0]).toBe(100);
    expect(valueScale([-5], { max: -100 }).domain[1]).toBe(-100);
    expect(valueScale([5], { min: 20, max: 20 }).domain).toEqual([18, 22]);
    expect(valueScale([5], { kind: "log", max: 1 }).domain[1]).toBe(1);
    // Too small to be divided, so there is room beside it as beside 0.
    expect(valueScale([-5e-324], { min: -3e-323 }).ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it("gives equal values and empty lists a finite domain", () => {
    expect(valueScale([]).domain).toEqual([0, 1]);
    expect(valueScale([null, undefined, Number.NaN], { baseline: "data" }).domain).toEqual([0, 1]);
    expect(valueScale([0]).domain).toEqual([0, 1]);
    expect(valueScale([0, 0], { baseline: "data" }).domain).toEqual([-1, 1]);
    const equal = valueScale([50, 50], { baseline: "data" });
    expect(equal.domain).toEqual([45, 55]);
    expect(equal.at(50)).toBe(50);
    // Not a mountain made of the last bit.
    expect(valueScale([0.3, 0.1 + 0.2], { baseline: "data" }).domain[0]).toBeLessThan(0.28);
  });

  it("puts ticks of a log scale at powers of ten, with 2 and 5 under three decades", () => {
    expect(valueScale([1, 100_000], { kind: "log" }).ticks).toEqual([
      1, 10, 100, 1_000, 10_000, 100_000,
    ]);
    const short = valueScale([3, 70], { kind: "log" });
    expect(short.ticks).toEqual([2, 5, 10, 20, 50, 100]);
    expect(short.domain).toEqual([2, 100]);
    expect(valueScale([0.03, 0.7], { kind: "log" }).ticks).toEqual([0.02, 0.05, 0.1, 0.2, 0.5, 1]);
    // Less than one step of these: round numbers instead.
    expect(valueScale([110, 190], { kind: "log" }).ticks).toEqual([100, 120, 140, 160, 180, 200]);
    expect(valueScale([1, 9], { kind: "log", min: 2.1, max: 4.9 }).ticks).toEqual([3, 4]);
    expect(valueScale([], { kind: "log" }).domain).toEqual([1, 10]);
  });

  it("never begins a log scale at 0, also where one stretch is asked for", () => {
    const { domain, ticks, at } = valueScale([6.01, 12], { kind: "log", ticks: 1 });
    expect(domain).toEqual([5, 15]);
    expect(ticks).toEqual([5, 10, 15]);
    expect(at(12)).toBeCloseTo(79.7, 1);
  });

  it("keeps a single stretch of a log scale that begins above 0", () => {
    expect(valueScale([100], { kind: "log", ticks: 1 }).domain).toEqual([80, 120]);
    expect(valueScale([100, 150], { kind: "log", ticks: 1 }).ticks).toEqual([100, 150]);
  });

  it("counts what is too small to be told from 0 as 0, and stays on its side", () => {
    for (const values of [[1e-306, 3e-306], [2.3e-308], [0]])
      expect(valueScale(values).domain).toEqual([0, 1]);
    expect(valueScale([-1e-306]).domain).toEqual([-1, 0]);
  });

  it("puts 0.5 and 2 equally far from 1 on a log scale", () => {
    const { at } = valueScale([0.1, 10], { kind: "log" });
    expect(at(1) - at(0.5)).toBeCloseTo(at(2) - at(1), 9);
  });

  it("has no place on a log scale for zero and below", () => {
    const scale = valueScale([0, -5, 1, 1_000], { kind: "log", min: 0 });
    expect(scale.domain).toEqual([1, 1_000]);
    expect(scale.at(0)).toBeNaN();
    expect(scale.at(-5)).toBeNaN();
    expect(valueScale([0, -5], { kind: "log" }).domain).toEqual([1, 10]);
  });

  it("is linear between -1 and 1 on a symlog scale, and takes zero and below", () => {
    const scale = valueScale([-500, 0, 20_000], { kind: "symlog" });
    expect(scale.domain).toEqual([-1_000, 100_000]);
    expect(scale.ticks).toEqual(
      [-1_000, -100, -10, -1, 0, 1, 10, 100, 1_000, 10_000, 100_000].filter((tick) =>
        scale.ticks.includes(tick),
      ),
    );
    expect(scale.ticks).toContain(0);
    expect(scale.at(1) - scale.at(0.5)).toBeCloseTo(scale.at(0.5) - scale.at(0), 9);
    expect(valueScale([-0.4, 0.8], { kind: "symlog" }).ticks).toEqual(niceTicks(-0.4, 0.8));
  });

  it("places nothing for a missing value", () => {
    const { at } = valueScale([1, 2]);
    for (const value of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(at(value)).toBeNaN();
    }
  });

  it("finds the value nearest to a place, on the axis as it is drawn", () => {
    const linear = valueScale([10, null, 80, 30]);
    expect(linear.nearest(linear.at(29))).toBe(3);
    expect(linear.nearest(-20)).toBe(0);
    expect(linear.nearest(300)).toBe(2);
    // Halfway between 1 and 100 on the screen is 10, not 50.
    const log = valueScale([1, 100], { kind: "log" });
    expect(log.nearest(log.at(20))).toBe(1);
    expect(valueScale([]).nearest(50)).toBeNull();
    expect(linear.nearest(Number.NaN)).toBeNull();
  });

  it("holds for huge, tiny, close and mixed numbers", () => {
    const lists: number[][] = [
      [1e300],
      [-1e300, 1e300],
      [Number.MAX_VALUE],
      [5e-324],
      [5e-324, 1e-323],
      [1e-300, 2e-300],
      [1e16, 1e16 + 2],
      [1_700_000_000_005, 1_700_000_000_011],
      [1e-12, 1e12],
      [-3, 1e15],
      [1, 1 + 2 ** -52],
    ];
    for (const values of lists) {
      for (const kind of ["linear", "log", "symlog"] as const) {
        for (const baseline of ["zero", "data"] as const) {
          for (const ends of [{}, { min: values[0] }, { max: values[0] }]) {
            const scale = valueScale(values, { kind, baseline, ...ends });
            const context = `${values} ${kind} ${baseline} ${JSON.stringify(ends)}: ${scale.domain}`;
            expectSound(scale, context);
            expect(scale.ticks.length, context).toBeLessThanOrEqual(11);
          }
        }
      }
    }
  });

  it("undoes each place, and stays sound, over random ranges of every kind", () => {
    const random = seeded(5);
    for (let i = 0; i < 1_500; i++) {
      const size = 10 ** Math.floor(random() * 20 - 8);
      const values = [random() * size, random() * size * 10 ** (random() * 4), random()];
      if (i % 3 === 0) values.push(-random() * size);
      const kind = (["linear", "log", "symlog"] as const)[i % 3];
      const baseline = i % 2 ? "zero" : "data";
      const ticks = 2 + (i % 6);
      const scale = valueScale(values, { kind, baseline, ticks });
      const context = `${values} ${kind} ${baseline} ${ticks}: ${scale.domain} | ${scale.ticks}`;
      expectSound(scale, context);
      expect(scale.ticks.length, context).toBeGreaterThanOrEqual(2);
      expect(scale.ticks.length, context).toBeLessThanOrEqual(2 * ticks + 1);
      for (const percent of [0, 12.5, 50, 99, 100]) {
        expect(Math.abs(scale.at(scale.invert(percent)) - percent), context).toBeLessThan(1e-9);
      }
    }
  });
});

describe("indexScale by label", () => {
  it("is xPercent, indexAt and the server's labels", () => {
    const random = seeded(9);
    for (const mode of ["point", "band"] as const) {
      for (const count of [1, 2, 3, 7, 12, 31, 100]) {
        const scale = indexScale(
          Array.from({ length: count }, (_, i) => `row ${i}`),
          { mode },
        );
        expect(scale.ticks).toEqual(labelledIndices(count, serverStride(count)));
        for (let i = 0; i < count; i++) expect(scale.at(i)).toBe(xPercent(i, count, mode));
        for (let i = 0; i < 50; i++) {
          const fraction = random() * 1.2 - 0.1;
          expect(scale.nearest(fraction * 100)).toBe(indexAt(fraction, count, mode));
        }
      }
    }
  });

  it("says how wide a row's band is", () => {
    expect(indexScale(["a", "b", "c", "d"], { mode: "band" }).band).toBe(25);
    expect(indexScale(["a", "b", "c", "d"], { mode: "point" }).band).toBe(0);
  });

  it("shows whole bands at both ends of a range", () => {
    const rows = Array.from({ length: 10 }, (_, i) => `row ${i}`);
    const band = indexScale(rows, { mode: "band", range: [2, 5] });
    expect(band.domain).toEqual([2, 5]);
    expect([2, 5].map(band.at)).toEqual([12.5, 87.5]);
    expect(band.ticks).toEqual([2, 3, 4, 5]);
    expect(band.nearest(-5)).toBe(2);
    expect(band.nearest(105)).toBe(5);
    const point = indexScale(rows, { mode: "point", range: [5, 2] });
    expect([2, 5].map(point.at)).toEqual([0, 100]);
    expect(point.at(8)).toBe(200);
    expect(indexScale(rows, { mode: "point", range: [3, 3] }).at(3)).toBe(50);
  });

  it("thins the rows it names from the latest back", () => {
    const rows = Array.from({ length: 10 }, (_, i) => `row ${i}`);
    expect(indexScale(rows, { mode: "band", ticks: 3 }).ticks).toEqual([1, 5, 9]);
    expect(indexScale(rows, { mode: "band", ticks: 3, range: [1, 6] }).ticks).toEqual([2, 4, 6]);
  });

  it("holds without rows and without a sound range", () => {
    const empty = indexScale([], { mode: "band" });
    expect(empty).toMatchObject({ domain: [0, 1], ticks: [], values: [], unit: null });
    expect(empty.nearest(50)).toBeNull();
    const rows = ["a", "b", "c"];
    for (const range of [null, undefined, [Number.NaN, 2] as const]) {
      expect(indexScale(rows, { mode: "point", range }).domain).toEqual([0, 2]);
    }
  });
});

describe("indexScale by time", () => {
  it("puts rows at their true distance", () => {
    const rows = ["2026-03-02", "2026-03-03", "2026-03-10"];
    const scale = indexScale(rows, { kind: "time", mode: "point" });
    expect(scale.values).toEqual(times(...rows));
    expect(scale.domain).toEqual(times("2026-03-02", "2026-03-10"));
    expect(scale.values.map(scale.at)).toEqual([0, 12.5, 100]);
    expect(scale.unit).toBe("day");
  });

  it("finds the nearest row by distance, also outside the ends and out of order", () => {
    const rows = ["2026-03-10", null, "2026-03-02", "nonsense", "2026-03-03"];
    const scale = indexScale(rows, { kind: "time", mode: "point" });
    expect(scale.values[1]).toBeNull();
    expect(scale.values[3]).toBeNull();
    expect(scale.at(scale.values[1])).toBeNaN();
    expect(scale.nearest(-10)).toBe(2);
    expect(scale.nearest(10)).toBe(4);
    expect(scale.nearest(50)).toBe(4);
    expect(scale.nearest(60)).toBe(0);
    expect(scale.nearest(110)).toBe(0);
  });

  it("gives the first of several rows at one time", () => {
    const rows = ["2026-03-01", "2026-03-05", "2026-03-05", "2026-03-09"];
    const scale = indexScale(rows, { kind: "time", mode: "point" });
    expect(scale.nearest(45)).toBe(1);
    expect(scale.nearest(55)).toBe(1);
  });

  it("agrees with a slow search over random times", () => {
    const random = seeded(21);
    const rows = Array.from({ length: 300 }, () => Math.floor(random() * 1e10));
    const scale = indexScale(rows, { kind: "time", mode: "point" });
    for (let i = 0; i < 300; i++) {
      const percent = random() * 120 - 10;
      const far = rows.map((row) => Math.abs(scale.at(row) - Math.min(100, Math.max(0, percent))));
      expect(far[scale.nearest(percent) as number]).toBe(Math.min(...far));
    }
  });

  it("never lands on a row out of sight", () => {
    const rows = ["2026-03-01", "2026-03-10", "2026-03-20"];
    const [from, to] = times("2026-03-05", "2026-03-12") as [number, number];
    const scale = indexScale(rows, { kind: "time", mode: "point", range: [from, to] });
    expect(scale.nearest(0)).toBe(1);
    expect(scale.nearest(100)).toBe(1);
    const between = indexScale(rows, { kind: "time", mode: "point", range: [from, from + DAY] });
    expect(between.nearest(50)).toBeNull();
  });

  it("gives days no ticks at noon, and months none between them", () => {
    const days = indexScale(["2026-03-02", "2026-03-03", "2026-03-04"], {
      kind: "time",
      mode: "band",
    });
    expect(days.ticks).toEqual(days.values);
    const months = indexScale(["2026-01", "2026-02", "2026-03"], { kind: "time", mode: "band" });
    expect(months).toMatchObject({ ticks: months.values, unit: "month" });
  });

  it("says how exactly its rows have to be written, which its ticks don't", () => {
    const rows = Array.from({ length: 200 }, (_, i) => Date.UTC(2026, 0, 1 + i));
    const scale = indexScale(rows, { kind: "time", mode: "point" });
    expect(scale).toMatchObject({ unit: "month", rowUnit: "day" });
    expect(indexScale(["a", "b"], { mode: "point" }).rowUnit).toBeNull();
    expect(indexScale([null], { kind: "time", mode: "point" }).rowUnit).toBeNull();
  });

  it("keeps the first and the last bar whole, each as wide as the closest two rows allow", () => {
    const rows = ["2026-03-01", "2026-03-02", "2026-03-04"];
    const scale = indexScale(rows, { kind: "time", mode: "band" });
    expect(scale.band).toBe(25);
    expect(scale.values.map(scale.at)).toEqual([12.5, 37.5, 87.5]);
  });

  it("stands in the zone", () => {
    const rows = ["2026-03-28", "2026-03-31"];
    const scale = indexScale(rows, { kind: "time", mode: "point", timeZone: "Europe/Berlin" });
    expect(scale.domain).toEqual(times("2026-03-27T23:00Z", "2026-03-30T22:00Z"));
    expect(scale.ticks).toHaveLength(4);
  });

  it("puts one row in the middle, with its own tick", () => {
    for (const mode of ["point", "band"] as const) {
      const scale = indexScale(["2026-03-01"], { kind: "time", mode });
      expect(scale.at(scale.values[0])).toBe(50);
      expect(scale.ticks).toEqual(scale.values);
      expect(scale.nearest(3)).toBe(0);
    }
  });

  it("is empty when no row has a time", () => {
    const scale = indexScale(["soon", null], { kind: "time", mode: "point" });
    expect(scale).toMatchObject({ domain: [0, 1], ticks: [] });
    expect(scale.nearest(50)).toBeNull();
  });
});

describe("indexScale by number", () => {
  it("takes the ends as they are and round ticks between them", () => {
    const scale = indexScale([3, 17, null, 96], { kind: "number", mode: "point", ticks: 4 });
    expect(scale.domain).toEqual([3, 96]);
    expect(scale.ticks).toEqual([25, 50, 75]);
    expect(scale.unit).toBeNull();
    expect(scale.nearest(scale.at(20))).toBe(1);
  });

  it("holds for one number of any size", () => {
    for (const value of [0, 7, -1e-9, 1e20, 1e300, 5e-324, -1.5e-323]) {
      for (const mode of ["point", "band"] as const) {
        const scale = indexScale([value], { kind: "number", mode });
        expect(scale.at(value)).toBeCloseTo(50, 9);
        expect(scale.ticks).toEqual([value]);
      }
    }
  });

  it("undoes each place", () => {
    const scale = indexScale([-4, 11, 12.5], { kind: "number", mode: "band", range: [0, 9] });
    for (const percent of [-20, 0, 33, 100, 140]) {
      expect(scale.at(scale.invert(percent))).toBeCloseTo(percent, 9);
    }
  });
});

describe("speed", () => {
  it("places 10,000 rows and finds the nearest 1,000 times in a moment", () => {
    const rows = Array.from({ length: 10_000 }, (_, i) => i * DAY);
    const best = { value: Number.POSITIVE_INFINITY, index: Number.POSITIVE_INFINITY };
    for (let run = 0; run < 10; run++) {
      const start = performance.now();
      valueScale(rows, { baseline: "data" });
      const middle = performance.now();
      const scale = indexScale(rows, { kind: "time", mode: "point", timeZone: "Asia/Tokyo" });
      for (let i = 0; i < 1_000; i++) scale.nearest(i / 10);
      best.value = Math.min(best.value, middle - start);
      best.index = Math.min(best.index, performance.now() - middle);
    }
    // About 1 ms and 10 ms. The rest is for a busy machine.
    expect(best.value).toBeLessThan(20);
    expect(best.index).toBeLessThan(100);
  });
});

describe("types", () => {
  it("refuses rows that don't fit the kind", () => {
    const mistakes = () => {
      // @ts-expect-error a text is no number
      indexScale(["1"], { kind: "number", mode: "point" });
      // @ts-expect-error a switch is no time
      indexScale([true], { kind: "time", mode: "point" });
      // @ts-expect-error points or bands has to be said
      indexScale([1], {});
      // @ts-expect-error there is no such scale
      valueScale([1], { kind: "sqrt" });
      // @ts-expect-error a place may have no row near it
      const row: number = indexScale([1], { mode: "point" }).nearest(4);
      return row;
    };
    expect(mistakes).toBeTypeOf("function");
    // A chart that only knows the kind at run time passes whatever its rows hold.
    const kind = "time" as "label" | "time" | "number";
    const rows: (string | number | null)[] = ["2026-03-01", 5];
    expectTypeOf(indexScale(rows, { kind, mode: "point" })).toEqualTypeOf<IndexScale>();
  });
});
