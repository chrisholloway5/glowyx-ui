import { describe, expect, it } from "vitest";
import { equalCircles, vennCircles, vennPicture, vennRegions } from "./venn-circles.js";
import { vennNumbers } from "./venn-sets.js";

const draw = (sets: number[], shared: Record<number, number>) => {
  const { sizes, parts } = vennNumbers(
    sets,
    Object.entries(shared).map(([mask, size]) => ({ mask: Number(mask), size })),
  );
  const { circles, masks, approximate } = vennPicture(sizes, parts, true);
  return { circles, parts, masks, approximate, regions: vennRegions(circles) };
};
const apart = (a?: { x: number; y: number }, b?: { x: number; y: number }) =>
  a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Number.NaN;

describe("vennCircles", () => {
  it("gives two circles their true areas and overlap", () => {
    for (const [a, b, shared] of [
      [165, 120, 45],
      [1000, 20, 5],
      [50, 50, 49],
    ] as const) {
      const { circles, regions, parts, approximate } = draw([a, b], { 3: shared });
      expect(Math.PI * (circles[0]?.r ?? 0) ** 2).toBeCloseTo(a);
      for (const mask of [1, 2, 3])
        expect(regions.get(mask)?.area).toBeCloseTo(parts[mask] ?? 0, 3);
      expect(approximate).toBe(false);
    }
  });

  it("puts a subset inside, and sets with nothing in common apart", () => {
    const inside = draw([100, 25], { 3: 25 });
    const [a, b] = inside.circles;
    expect(apart(a, b) + (b?.r ?? 0)).toBeLessThan(a?.r ?? 0);
    expect(inside.regions.get(3)?.area).toBeCloseTo(25);
    expect(inside.regions.has(2)).toBe(false);
    // The path of the ring goes round the hole the other way.
    expect(inside.regions.get(1)?.path.match(/M/g)).toHaveLength(2);

    const away = draw([100, 25], {});
    expect(apart(away.circles[0], away.circles[1])).toBeGreaterThan(
      (away.circles[0]?.r ?? 0) + (away.circles[1]?.r ?? 0),
    );
    const same = draw([30, 30], { 3: 30 });
    expect([...same.regions.keys()]).toEqual([3]);
  });

  it("finds three circles close to their numbers, and knows when they aren't", () => {
    const good = draw([100, 90, 80], { 3: 31, 5: 29, 6: 27, 7: 14 });
    expect(good.approximate).toBe(false);
    // Much in all pairs and nothing in all three: no circles can do that.
    const bad = draw([100, 100, 100], { 3: 45, 5: 45, 6: 45, 7: 0 });
    expect(bad.approximate).toBe(true);
    // What all three share is nothing, but it is to be seen.
    expect(bad.parts[7]).toBe(0);
    expect(bad.masks).toContain(7);
  });

  it("puts two that are apart into a third that holds both", () => {
    const { approximate } = draw([100, 20, 20], { 3: 20, 5: 20 });
    expect(approximate).toBe(false);
  });

  it("draws every part of the textbook picture", () => {
    expect(vennRegions(equalCircles(2)).size).toBe(3);
    const three = vennRegions(equalCircles(3));
    expect(three.size).toBe(7);
    expect(three.get(1)?.area).toBeCloseTo(three.get(4)?.area ?? 0);
  });

  it("has nothing to draw without sets, and no circle for an empty one", () => {
    expect(vennCircles([0], [0])).toEqual([]);
    expect([...draw([10, 0], {}).regions.keys()]).toEqual([1]);
  });
});
