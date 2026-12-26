import { describe, expect, it } from "vitest";
import { vennNumbers } from "./venn-sets.js";

describe("vennNumbers", () => {
  it("counts what is in exactly these sets", () => {
    const { parts, total, wrong } = vennNumbers(
      [100, 80, 60],
      [
        { mask: 3, size: 30 },
        { mask: 5, size: 20 },
        { mask: 6, size: 25 },
        { mask: 7, size: 10 },
      ],
    );
    expect(parts.slice(1)).toEqual([60, 35, 20, 25, 10, 15, 10]);
    expect(total).toBe(175);
    expect(wrong.size).toBe(0);
  });

  it("cuts an overlap to its smaller set, and tells of it", () => {
    const { parts, wrong } = vennNumbers([100, 40], [{ mask: 3, size: 60 }]);
    expect(parts).toEqual([0, 60, 0, 40]);
    expect([...wrong]).toEqual([[3, 60]]);
  });

  it("never leaves less than nothing in a part, whatever it is given", () => {
    const cases = [
      [10, 10, 10, 10, 10, 0, 0],
      [10, 8, 8, 8, 8, 1, 0],
      [5, 50, 50, 5, 5, 50, 50],
      [10, 20, 30, -4, Number.NaN, 12, 40],
    ];
    for (const [a, b, c, ab, ac, bc, abc] of cases) {
      const { parts, sizes } = vennNumbers(
        [a, b, c],
        [
          { mask: 3, size: ab },
          { mask: 5, size: ac },
          { mask: 6, size: bc },
          { mask: 7, size: abc },
        ],
      );
      expect(Math.min(...parts)).toBeGreaterThanOrEqual(0);
      const first = [1, 3, 5, 7].reduce((sum, mask) => sum + (parts[mask] as number), 0);
      expect(first).toBeCloseTo(sizes[1] as number);
    }
  });

  it("takes what three share as shared by two", () => {
    expect(vennNumbers([10, 10, 10], [{ mask: 7, size: 4 }]).parts).toEqual([
      0, 6, 6, 0, 6, 0, 0, 4,
    ]);
  });

  it("takes an overlap without a size as one that wasn't given", () => {
    const { parts, wrong } = vennNumbers(
      [10, 10, 10],
      [
        { mask: 3, size: undefined },
        { mask: 7, size: 4 },
      ],
    );
    expect(parts).toEqual([0, 6, 6, 0, 6, 0, 0, 4]);
    expect(wrong.size).toBe(0);
  });

  it("knows one set, none, and one without a size", () => {
    expect(vennNumbers([7], []).parts).toEqual([0, 7]);
    expect(vennNumbers([], []).total).toBe(0);
    expect(vennNumbers([undefined, 3], []).parts).toEqual([0, 0, 3, 0]);
  });
});
