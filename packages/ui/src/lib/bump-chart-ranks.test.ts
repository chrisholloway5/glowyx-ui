import { describe, expect, it } from "vitest";
import { linesOf, placesOf, ribbonsOf } from "./bump-chart-ranks.js";

describe("placesOf", () => {
  it("gives equal values one place and skips the next", () => {
    expect(placesOf([[9], [7], [7], [3], [null]], "highest")).toEqual([[1], [2], [2], [4], [null]]);
  });

  it("puts the smallest first when low is good", () => {
    expect(placesOf([[62.1], [59.8], [0]], "lowest")).toEqual([[3], [2], [1]]);
  });
});

describe("linesOf", () => {
  it("gives two that share a place a line each, and the one that was above stays above", () => {
    const { lines, count } = linesOf(
      [
        [3, 2],
        [1, 1],
        [2, 2],
      ],
      [0, 1],
      10,
    );
    // The third was second before, so it stands above the first.
    expect(lines).toEqual([
      [3, 3],
      [1, 1],
      [2, 2],
    ]);
    expect(count).toBe(3);
  });

  it("leaves out what is below the last place, but nobody who shares it", () => {
    const { lines, count } = linesOf([[1], [2], [2], [4]], [0], 2);
    expect(lines).toEqual([[1], [2], [3], [null]]);
    expect(count).toBe(3);
  });

  it("keeps given places where they are when some are missing", () => {
    expect(linesOf([[3], [7]], [0], 10).lines).toEqual([[3], [7]]);
  });
});

describe("ribbonsOf", () => {
  const thickness = (ribbon: { top: number; bottom: number } | null | undefined) =>
    ribbon ? ribbon.bottom - ribbon.top : null;

  it("draws a value twice as large twice as thick, and fills the plot in the fullest row", () => {
    const ribbons = ribbonsOf(
      [
        [60, 30],
        [30, 15],
      ],
      [
        [1, 1],
        [2, 2],
      ],
      { least: 1, gap: 4 },
    );
    expect(thickness(ribbons[0]?.[0])).toBeCloseTo(64);
    expect(thickness(ribbons[1]?.[0])).toBeCloseTo(32);
    expect(ribbons[1]?.[0]?.bottom).toBeCloseTo(100);
    expect(thickness(ribbons[0]?.[1])).toBeCloseTo(32);
  });

  it("never makes one thinner than the least, nor the row longer than the plot", () => {
    const ribbons = ribbonsOf([[1000], [1], [0], [-5]], [[1], [2], [3], [4]], {
      least: 2,
      gap: 1,
    });
    expect(ribbons.slice(1).map((list) => thickness(list[0]))).toEqual([
      expect.closeTo(2),
      expect.closeTo(2),
      expect.closeTo(2),
    ]);
    expect(ribbons[3]?.[0]?.bottom).toBeCloseTo(100);
  });

  it("fits a hundred ribbons, and takes nothing at all", () => {
    const many = Array.from({ length: 100 }, (_, i) => [i]);
    const lines = many.map((_, i) => [i + 1]);
    expect(ribbonsOf(many, lines, { least: 2, gap: 2 })[99]?.[0]?.bottom).toBeCloseTo(100);
    expect(ribbonsOf([], [], { least: 1, gap: 1 })).toEqual([]);
    expect(ribbonsOf([[null]], [[null]], { least: 1, gap: 1 })).toEqual([[null]]);
  });
});
