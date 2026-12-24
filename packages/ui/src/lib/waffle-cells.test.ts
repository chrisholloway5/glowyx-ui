import { describe, expect, it } from "vitest";
import { cellAt, cellPlace, shareCells, sharePercents } from "./waffle-cells.js";

const sumOf = ({ cells, rest }: { cells: number[]; rest: number }) =>
  cells.reduce((all, value) => all + value, rest);

describe("shareCells", () => {
  it("always adds up to the number of cells", () => {
    expect(shareCells([1, 1, 1], 100)).toEqual({ cells: [34, 33, 33], rest: 0 });
    expect(shareCells([335, 335, 330], 100)).toEqual({ cells: [34, 33, 33], rest: 0 });
    for (const values of [
      [1, 2, 3, 4, 5, 6, 7],
      [0.1, 0.2, 0.3],
      [1e6, 1, 1, 1],
    ]) {
      expect(sumOf(shareCells(values, 100))).toBe(100);
      expect(sumOf(shareCells(values, 37))).toBe(37);
    }
  });

  it("gives a small part one cell, taken from the largest", () => {
    expect(shareCells([999, 1], 100).cells).toEqual([99, 1]);
    expect(shareCells([600, 398, 1, 1], 100).cells).toEqual([58, 40, 1, 1]);
  });

  it("leaves the rest of a total", () => {
    expect(shareCells([31], 100, 100)).toEqual({ cells: [31], rest: 69 });
    expect(shareCells([12], 40, 40)).toEqual({ cells: [12], rest: 28 });
  });

  it("never looks full before the total is reached", () => {
    expect(shareCells([999], 100, 1000)).toEqual({ cells: [99], rest: 1 });
  });

  it("is full at the total, also when the sum misses it by a hair", () => {
    const tenths = Array.from({ length: 10 }, () => 0.1);
    expect(shareCells(tenths, 100, 1).rest).toBe(0);
    expect(sharePercents(tenths, 1)).toEqual(tenths.map(() => 10));
  });

  it("is full past the total", () => {
    expect(shareCells([90, 30], 100, 100)).toEqual({ cells: [75, 25], rest: 0 });
  });

  it("takes no cells for nothing", () => {
    expect(shareCells([], 100)).toEqual({ cells: [], rest: 100 });
    expect(shareCells([], 100, 50)).toEqual({ cells: [], rest: 100 });
  });

  it("stops where there are more parts than cells", () => {
    expect(sumOf(shareCells([5, 4, 3, 2, 1], 3))).toBe(3);
  });
});

describe("sharePercents", () => {
  it("adds up to 100 without a total", () => {
    expect(sharePercents([1, 1, 1])).toEqual([34, 33, 33]);
  });

  it("is of the total where there is one", () => {
    expect(sharePercents([31], 100)).toEqual([31]);
    expect(sharePercents([90, 60], 100)).toEqual([90, 60]);
  });

  it("is never 100 together before the total is reached", () => {
    expect(sharePercents([999], 1000)).toEqual([99]);
    expect(sharePercents([600, 399], 1000)).toEqual([59, 40]);
    expect(sharePercents([1000], 1000)).toEqual([100]);
  });
});

describe("cellPlace", () => {
  it("goes up row by row, or to the right column by column", () => {
    expect(cellPlace(12, 10, 4, "rows")).toEqual({ column: 2, row: 1 });
    expect(cellPlace(12, 10, 4, "columns")).toEqual({ column: 3, row: 0 });
  });

  it("is what cellAt turns round", () => {
    for (const direction of ["rows", "columns"] as const) {
      for (let cell = 0; cell < 40; cell += 1) {
        const { column, row } = cellPlace(cell, 10, 4, direction);
        expect(cellAt(column, row, 10, 4, direction)).toBe(cell);
      }
    }
  });
});
