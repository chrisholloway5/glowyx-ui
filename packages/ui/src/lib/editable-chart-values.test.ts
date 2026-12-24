import { describe, expect, it } from "vitest";
import {
  addExactly,
  changedValues,
  type RowRules,
  snapped,
  sumOf,
} from "./editable-chart-values.js";

const rules = (given: Partial<RowRules> = {}): RowRules => ({
  step: 1,
  min: 0,
  isLocked: () => false,
  keepTotal: false,
  ...given,
});

describe("snapped", () => {
  it("lands on the steps from min up, and stays within the bounds", () => {
    expect(snapped(12.4, rules({ step: 5 }))).toBe(10);
    expect(snapped(0.29999, rules({ step: 0.1 }))).toBe(0.3);
    expect(snapped(8, rules({ step: 4, min: 1 }))).toBe(9);
    expect(snapped(99, rules({ step: 4, max: 50 }))).toBe(50);
    expect(snapped(-3, rules())).toBe(0);
    expect(snapped(2.4e-7, rules({ step: 1e-7 }))).toBe(2e-7);
  });
});

describe("changedValues", () => {
  it("changes one row, and gives back the same list when nothing changes", () => {
    const values = [1, null, 3];
    expect(changedValues(values, 1, 7.2, rules())).toEqual([1, 7, 3]);
    expect(changedValues(values, 0, 1.3, rules())).toBe(values);
    expect(changedValues(values, 0, Number.NaN, rules())).toBe(values);
  });

  it("leaves a typed number as it is, within the bounds", () => {
    expect(changedValues([1], 0, 1234.5, rules({ step: 100 }), true)).toEqual([1234.5]);
    expect(changedValues([1], 0, 1234.5, rules({ max: 1000 }), true)).toEqual([1000]);
  });

  it("takes from the others by their size", () => {
    expect(changedValues([20, 60, 20], 0, 40, rules({ keepTotal: true }))).toEqual([40, 45, 15]);
    expect(changedValues([40, 45, 15], 0, 20, rules({ keepTotal: true }))).toEqual([20, 60, 20]);
  });

  it("shares equally where all others have nothing", () => {
    expect(changedValues([9, 0, 0, 0], 0, 0, rules({ keepTotal: true }))).toEqual([0, 3, 3, 3]);
  });

  it.each([1, 0.1, 0.01, 5, 0.25])("keeps the sum at a step of %s", (step) => {
    const keep = rules({ step, max: 60, keepTotal: true });
    // Values that aren't on the steps, too.
    let values: readonly (number | null)[] = [33.3, 12.7, null, 25, 29];
    for (const [row, wanted] of [
      [0, 41.3],
      [2, 17],
      [3, 0],
      [1, 60],
      [4, 3.33],
    ] as const) {
      values = changedValues(values, row, wanted, keep);
      expect(sumOf(values)).toBe(100);
      for (const value of values) {
        expect(value ?? 0).toBeGreaterThanOrEqual(0);
        expect(value ?? 0).toBeLessThanOrEqual(60);
      }
    }
  });

  it("stops when nothing is left to take, and never touches a locked row", () => {
    const locked = rules({ keepTotal: true, isLocked: (row) => row === 2 });
    expect(changedValues([10, 20, 70], 0, 90, locked)).toEqual([30, 0, 70]);
    expect(changedValues([10, 20, 70], 2, 5, locked)).toEqual([10, 20, 70]);
    expect(changedValues([10, null, 70], 0, 90, locked)).toEqual([10, null, 70]);
  });
});

describe("changedValues for a row without a value", () => {
  it("leaves it empty where the others can't give as much as min", () => {
    const keep = rules({ keepTotal: true, min: 10 });
    expect(changedValues([null, 13], 0, 11, keep)).toEqual([null, 13]);
    expect(changedValues([null, 30], 0, 11, keep)).toEqual([11, 19]);
  });
});

describe("addExactly", () => {
  it("has no noise", () => {
    expect(addExactly(0.1, 0.2)).toBe(0.3);
    expect(sumOf([0.1, 0.7, null, 0.2])).toBe(1);
  });
});
