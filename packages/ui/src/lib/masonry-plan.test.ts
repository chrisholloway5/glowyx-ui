import { describe, expect, it } from "vitest";
import { type MasonryPlan, masonryPlan } from "./masonry-plan.js";

/** Which rows and which column a card takes. */
const areaOf = (plan: MasonryPlan, at: number) =>
  (plan.areas[at] ?? "").split(" / ").map(Number) as [number, number, number];
/** Where a card's part of the grid begins and ends. */
function reachOf(plan: MasonryPlan, at: number): [number, number] {
  const [from, , to] = areaOf(plan, at);
  const until = (line: number) => plan.rows.slice(0, line - 1).reduce((sum, row) => sum + row, 0);
  return [until(from), until(to)];
}

/** The same numbers in the same order on every computer. */
function* dice(seed: number): Generator<number, never> {
  let state = seed;
  for (;;) {
    state = (state * 48271) % 2147483647;
    yield state / 2147483647;
  }
}

describe("masonryPlan", () => {
  it("puts the next card into the shortest column", () => {
    const plan = masonryPlan([100, 50, 80, 40, 60], { count: 3 });
    expect(plan.columns).toEqual([0, 1, 2, 1, 2]);
    expect(plan.tops).toEqual([0, 0, 0, 50, 80]);
  });

  it("counts the gap below each card, and none at the end", () => {
    const plan = masonryPlan([100, 50, 30], { count: 2, gap: 10 });
    expect(plan.columns).toEqual([0, 1, 1]);
    expect(plan.tops).toEqual([0, 0, 60]);
    expect(plan.rows).toEqual([60, 40]);
    expect(plan.areas).toEqual(["1 / 1 / 3", "1 / 2 / 2", "2 / 2 / 3"]);
  });

  it("keeps cards of about the same height in the order in which people read", () => {
    const heights = [100, 96, 104, 98, 101, 97];
    expect(masonryPlan(heights, { count: 3 }).columns).toEqual([0, 1, 2, 1, 0, 2]);
    expect(masonryPlan(heights, { count: 3, tolerance: 16 }).columns).toEqual([0, 1, 2, 0, 1, 2]);
  });

  it("deals them out in turn without a limit", () => {
    const plan = masonryPlan([500, 1, 1, 500, 1, 1, 1], { count: 3, tolerance: Infinity });
    expect(plan.columns).toEqual([0, 1, 2, 0, 1, 2, 0]);
  });

  it("leaves cards in the columns that they keep, if those are still there", () => {
    const heights = [100, 50, 30, 20];
    expect(masonryPlan(heights, { count: 2, kept: [0, 1, 0] }).columns).toEqual([0, 1, 0, 1]);
    expect(masonryPlan(heights, { count: 2, kept: [0, 1, 4, Number.NaN] }).columns).toEqual([
      0, 1, 1, 1,
    ]);
  });

  it("leaves neither room nor a gap for a card that shows nothing", () => {
    const plan = masonryPlan([40, 0, 30, 0], { count: 1, gap: 10 });
    expect(plan.tops).toEqual([0, 50, 50, 90]);
    expect(plan.rows).toEqual([50, 30]);
    expect(masonryPlan([0, 0], { count: 2, gap: 10 }).rows).toEqual([]);
  });

  it("takes no cards, one card and no columns", () => {
    expect(masonryPlan([], { count: 3, gap: 10 })).toEqual({
      columns: [],
      tops: [],
      rows: [],
      areas: [],
    });
    expect(masonryPlan([70], { count: 3, gap: 10 })).toMatchObject({
      columns: [0],
      rows: [70],
      areas: ["1 / 1 / 2"],
    });
    expect(masonryPlan([70, 20], { count: 0 }).columns).toEqual([0, 0]);
  });

  it("gives each card at least its own height, and never the place of another", () => {
    const next = dice(11);
    for (let round = 0; round < 200; round++) {
      const count = 1 + Math.floor(next.next().value * 6);
      const gap = Math.floor(next.next().value * 30);
      const tolerance = round % 4 === 0 ? Infinity : Math.floor(next.next().value * 50);
      const heights = Array.from(
        { length: Math.floor(next.next().value * 40) },
        () => 1 + Math.floor(next.next().value * 300),
      );
      const plan = masonryPlan(heights, { count, gap, tolerance });
      const ends = Array.from({ length: count }, () => 0);
      const highest = Math.max(0, ...heights.map((height, at) => (plan.tops[at] ?? 0) + height));
      expect(plan.rows.reduce((sum, row) => sum + row, 0)).toBe(highest);
      expect(plan.rows.every((row) => row > 0)).toBe(true);
      heights.forEach((height, at) => {
        const column = plan.columns[at] ?? -1;
        const [from, to] = reachOf(plan, at);
        expect(areaOf(plan, at)[1]).toBe(column + 1);
        expect(from).toBe(plan.tops[at]);
        expect(from).toBeGreaterThanOrEqual(ends[column] ?? Number.NaN);
        expect(to - from).toBeGreaterThanOrEqual(height);
        ends[column] = to;
      });
    }
  });
});
