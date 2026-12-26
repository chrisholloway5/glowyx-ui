import { describe, expect, it } from "vitest";
import { seeded } from "./seeded-random.js";
import {
  moveInSplit,
  placesFor,
  type SplitLine,
  settleSplit,
  shareEvenly,
  splitEvenly,
} from "./split-input-math.js";

const line = (value: number, more: Partial<SplitLine> = {}): SplitLine => ({
  value,
  min: 0,
  max: 100,
  locked: false,
  ...more,
});
const add = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);

describe("splitEvenly", () => {
  it.each([
    [100, 3, 1, [34, 33, 33]],
    [100, 3, 0.01, [33.34, 33.33, 33.33]],
    [0.05, 3, 0.01, [0.02, 0.02, 0.01]],
    [-10, 3, 0.01, [-3.34, -3.33, -3.33]],
    [2, 5, 1, [1, 1, 0, 0, 0]],
    [100, 3, 5, [35, 35, 30]],
    // The step doesn't fit into the total: all of it is shared out nevertheless.
    [10, 2, 3, [6, 4]],
    [100, 1, 1, [100]],
    [0, 2, 1, [0, 0]],
    [100, 0, 1, []],
  ])("shares %d between %d in steps of %d", (total, count, step, parts) => {
    expect(splitEvenly(total, count, step)).toEqual(parts);
  });
});

it("knows how many places a number needs", () => {
  expect(placesFor([1, 0.25, 1e-3])).toBe(3);
  expect(placesFor([1 / 3])).toBe(6);
  expect(placesFor([])).toBe(0);
});

describe("moveInSplit", () => {
  it("takes from the others in proportion to what they have", () => {
    expect(moveInSplit([line(20), line(60), line(20)], 0, 60, 1)).toEqual([60, 30, 10]);
    expect(moveInSplit([line(60), line(30), line(10)], 0, 20, 1)).toEqual([20, 60, 20]);
  });

  it("gives to all alike when none has anything", () => {
    expect(moveInSplit([line(100), line(0), line(0)], 0, 50, 1)).toEqual([50, 25, 25]);
  });

  it("stops where the others have no more to give", () => {
    const lines = [line(20), line(50, { min: 40 }), line(30, { locked: true })];
    expect(moveInSplit(lines, 0, 90, 1)).toEqual([30, 40, 30]);
    expect(moveInSplit([line(40), line(60, { locked: true })], 0, 50, 1)).toEqual([40, 60]);
  });

  it("keeps the sum, the limits and what is locked, 500 times", () => {
    const random = seeded(7);
    const upTo = (most: number) => Math.floor(random() * (most + 1));
    for (let round = 0; round < 500; round++) {
      const count = 2 + upTo(6);
      const step = [1, 5, 25][upTo(2)] as number;
      const limits = Array.from({ length: count }, () =>
        line(upTo(400), { min: upTo(80), max: 400 + upTo(600), locked: random() < 0.2 }),
      );
      // One that is free to move takes what the sum needs.
      limits[0] = line(0, { max: 100_000 });
      const total = 1000 + add(limits.map(({ value }) => value));
      const settled = settleSplit(limits, total, step);
      expect(add(settled)).toBe(total);
      const lines = limits.map((each, i) => ({ ...each, value: settled[i] as number }));
      const index = upTo(count - 1);
      const moved = moveInSplit(lines, index, upTo(1000), step);
      expect(add(moved)).toBe(total);
      for (const [i, { value, min, max, locked }] of lines.entries()) {
        expect(Number.isInteger(moved[i])).toBe(true);
        if (locked && i !== index) expect(moved[i]).toBe(value);
        if (!locked) {
          expect(moved[i]).toBeGreaterThanOrEqual(min);
          expect(moved[i]).toBeLessThanOrEqual(max);
        }
      }
    }
  });
});

describe("shareEvenly", () => {
  it("heeds a least and a most", () => {
    const lines = [line(0, { max: 10 }), line(0, { min: 60 }), line(0)];
    expect(shareEvenly(lines, 100, 1)).toEqual([10, 60, 30]);
  });
});
