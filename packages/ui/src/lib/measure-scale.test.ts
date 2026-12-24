import { describe, expect, it } from "vitest";
import { bandOf, type MeasureBand, measureScale } from "./measure-scale.js";

const low: MeasureBand = { to: 40, label: "Low", tone: "error" };
const fair: MeasureBand = { to: 70, label: "Fair", tone: "warning" };
const good: MeasureBand = { to: 100, label: "Good", tone: "success" };
const bands = [low, fair, good];

const tickValues = (options: Parameters<typeof measureScale>[0]) =>
  measureScale(options).ticks.map(({ value }) => value);

/** The milliseconds of the fastest of five runs: the others also measure what else the machine does. */
function fastest(run: () => void): number {
  const times = Array.from({ length: 5 }, () => {
    const before = performance.now();
    run();
    return performance.now() - before;
  });
  return Math.min(...times);
}

describe("measureScale", () => {
  it("places a value and its target from 0 to 100, unless told otherwise", () => {
    expect(measureScale({ value: 25, target: 80 })).toMatchObject({
      fraction: 0.25,
      clamped: 25,
      overflow: null,
      origin: 0,
      target: 0.8,
    });
    expect(measureScale({ min: 35, max: 43, value: 37 }).fraction).toBe(0.25);
  });

  it("holds the mark at the ends and says which it lies past", () => {
    expect(measureScale({ value: 112 })).toMatchObject({
      fraction: 1,
      clamped: 100,
      overflow: "above",
    });
    expect(measureScale({ value: -3, target: 400 })).toMatchObject({
      fraction: 0,
      clamped: 0,
      overflow: "below",
      target: 1,
    });
    expect(measureScale({ value: 100 }).overflow).toBeNull();
    expect(measureScale({ value: 0 }).overflow).toBeNull();
  });

  it("starts a fill at zero, or at the end nearest to it", () => {
    expect(measureScale({ min: -50, max: 150 }).origin).toBe(0.25);
    expect(measureScale({ min: 20, max: 30 }).origin).toBe(0);
    expect(measureScale({ min: -30, max: -20 }).origin).toBe(1);
  });

  it.each([null, undefined, Number.NaN, Number.POSITIVE_INFINITY])(
    "has no place for a value of %s, and still draws the scale",
    (value) => {
      const scale = measureScale({ value, bands, ticks: 3 });
      expect(scale).toMatchObject({ fraction: null, clamped: null, overflow: null, band: null });
      expect(scale.bands).toHaveLength(3);
      expect(scale.ticks).toHaveLength(3);
    },
  );

  it.each([
    [100, 100],
    [100, 0],
    [Number.NaN, 100],
    [0, Number.POSITIVE_INFINITY],
  ])("is no scale from %d to %d", (min, max) => {
    expect(measureScale({ min, max, value: 50, target: 60, bands, ticks: 5 })).toEqual({
      fraction: null,
      clamped: null,
      overflow: null,
      origin: 0,
      target: null,
      band: null,
      bands: [],
      ticks: [],
    });
  });

  it("sorts the bands and cuts them to the scale", () => {
    const given = [good, low, fair];
    expect(measureScale({ min: 50, max: 90, bands: given }).bands).toEqual([
      { start: 0, end: 0.5, band: fair },
      { start: 0.5, end: 1, band: good },
    ]);
    expect(given).toEqual([good, low, fair]);
  });

  it("leaves a rest that no band covers without one", () => {
    const { bands: stretches, band } = measureScale({ value: 90, bands: [low, fair] });
    expect(stretches.at(-1)).toEqual({ start: 0.7, end: 1, band: null });
    expect(band).toBeNull();
    expect(measureScale({ value: 90 }).bands).toEqual([]);
  });

  it("lets a last band have no end, and leaves out one that ends nowhere", () => {
    const open = { ...good, to: Number.POSITIVE_INFINITY };
    const odd = { ...good, to: Number.NaN };
    expect(measureScale({ value: 5000, bands: [open, odd, low] })).toMatchObject({
      band: open,
      bands: [{ band: low }, { band: open, end: 1 }],
    });
  });

  it("keeps the band of the end for a value past it", () => {
    expect(measureScale({ value: 112, bands }).band).toBe(good);
    expect(measureScale({ value: -8, bands }).band).toBe(low);
  });

  it("joins the bands without a gap or an overlap", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ ...low, to: ((i * 7) % 30) * 3.3 }));
    const { bands: stretches } = measureScale({ bands: many });
    expect(stretches[0]?.start).toBe(0);
    expect(stretches.at(-1)?.end).toBe(1);
    for (let i = 1; i < stretches.length; i++) {
      expect(stretches[i]?.start).toBe(stretches[i - 1]?.end);
    }
  });

  it.each([
    [0, 100, 5, [0, 25, 50, 75, 100]],
    [0, 100, 6, [0, 20, 40, 60, 80, 100]],
    [0, 100, 3, [0, 50, 100]],
    [1, 14, 5, [2.5, 5, 7.5, 10, 12.5]],
    [35, 42, 5, [36, 38, 40, 42]],
    [-20, 50, 5, [-20, 0, 20, 40]],
    [0, 1, 5, [0, 0.25, 0.5, 0.75, 1]],
    [0, 0.0003, 3, [0, 0.0001, 0.0002, 0.0003]],
    [0.1 + 0.2, 0.5, 3, [0.3, 0.4, 0.5]],
    [6.5, 7.5, 5, [6.6, 6.8, 7, 7.2, 7.4]],
    [0, 9e12, 3, [0, 2.5e12, 5e12, 7.5e12]],
  ])("picks round ticks from %d to %d", (min, max, ticks, expected) => {
    expect(tickValues({ min, max, ticks })).toEqual(expected);
  });

  it("comes near the count that was asked for, on any scale", () => {
    for (let i = 0; i < 400; i++) {
      const min = (i * 37.7) % 91;
      const max = min + 1.13 ** (i % 97);
      const count = 3 + (i % 8);
      const { length } = tickValues({ min, max, ticks: count });
      expect(length, `${count} from ${min} to ${max}`).toBeGreaterThan(count / 1.6);
      expect(length, `${count} from ${min} to ${max}`).toBeLessThan(count * 1.6);
    }
  });

  it("puts given ticks in order, once each, and leaves out those outside", () => {
    const ticks = [75, 0, 25, 25, 300, Number.NaN, -1];
    expect(measureScale({ ticks }).ticks).toEqual([
      { value: 0, at: 0 },
      { value: 25, at: 0.25 },
      { value: 75, at: 0.75 },
    ]);
  });

  it("never draws a wall of ticks", () => {
    expect(tickValues({ ticks: 1e9 }).length).toBeLessThanOrEqual(201);
    for (const ticks of [0, -4, Number.NaN]) expect(tickValues({ ticks })).toEqual([]);
  });

  it("holds for the widest and the smallest scales", () => {
    const widest = measureScale({ min: -1.7e308, max: 1.7e308, value: 0, ticks: 4, bands: [low] });
    expect(widest.fraction).toBe(0.5);
    expect(widest.ticks.map(({ value }) => value)).toEqual([-1e308, 0, 1e308]);
    expect(measureScale({ min: 0, max: 4e-300, value: 1e-300 }).fraction).toBeCloseTo(0.25, 12);
    expect(tickValues({ min: 1e15, max: 1e15 + 1, ticks: 4 }).length).toBeLessThanOrEqual(5);
  });

  it("places 10,000 values in a moment", () => {
    const time = fastest(() => {
      for (let value = 0; value < 10_000; value++) measureScale({ max: 10_000, value, bands });
    });
    // 5 ms measured.
    expect(time).toBeLessThan(500);
  });
});

describe("bandOf", () => {
  it.each([
    [-10, low],
    [39.9, low],
    [40, fair],
    [70, good],
    [100, good],
    [100.1, null],
    [null, null],
    [undefined, null],
    [Number.NaN, null],
  ])("finds the band of %s: a border belongs to the one above", (value, band) => {
    expect(bandOf(value, [good, fair, low])).toBe(band);
  });

  it("finds none without bands", () => {
    expect(bandOf(5, [])).toBeNull();
  });
});
