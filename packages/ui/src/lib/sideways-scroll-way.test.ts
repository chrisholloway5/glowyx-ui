import { describe, expect, it } from "vitest";
import { canBegin, homeOf, markAt, shareAt, sidewaysWay } from "./sideways-scroll-way.js";

const room = { view: 800, bar: 0, stage: 400, from: 1000, after: 900, over: 1200, pace: 1 };

describe("sidewaysWay", () => {
  it("holds the row in the middle for as long as it is too wide", () => {
    expect(sidewaysWay(room)).toEqual({ top: 200, start: 800, length: 1200, height: 1600 });
  });

  it("goes faster with another pace, and stands lower under a bar", () => {
    expect(sidewaysWay({ ...room, pace: 2 })).toMatchObject({ length: 600, height: 1000 });
    expect(sidewaysWay({ ...room, bar: 100 })).toMatchObject({ top: 250, start: 750 });
  });

  it("begins at once when the page opens with it above the middle", () => {
    expect(sidewaysWay({ ...room, from: 50 })).toMatchObject({ top: 50, start: 0 });
  });

  it("adds what the page lacks when little follows", () => {
    // The page ends at 1000 + 1800, so its last screen begins at 2000, where the way ends.
    expect(sidewaysWay({ ...room, after: 0 })).toMatchObject({ height: 1800, start: 800 });
  });

  it("has none where people have to swipe", () => {
    expect(sidewaysWay({ ...room, over: 0 })).toBeNull();
    expect(sidewaysWay({ ...room, over: 1 })).toBeNull();
    expect(sidewaysWay({ ...room, stage: 801 })).toBeNull();
    expect(sidewaysWay({ ...room, stage: 750, bar: 60 })).toBeNull();
    expect(sidewaysWay({ ...room, view: 479, stage: 100 })).toBeNull();
  });
});

describe("canBegin", () => {
  it("waits until what follows is out of sight", () => {
    expect(canBegin(room, 0, false)).toBe(true);
    expect(canBegin(room, 600, false)).toBe(true);
    expect(canBegin(room, 601, true)).toBe(false);
  });

  it("waits for the first scrolling when all of it is in sight at the top of the page", () => {
    const high = { ...room, from: 100 };
    expect(canBegin(high, 0, false)).toBe(false);
    expect(canBegin(high, 40, true)).toBe(true);
    expect(canBegin(high, 900, true)).toBe(false);
  });
});

describe("the place in the row", () => {
  const spots = [0, 424, 848, 1272].map((start) => ({ start, size: 400 }));

  it("is at the first item at the start and at the last at the end", () => {
    expect(markAt(spots, 0, 1672)).toEqual([0, 0]);
    expect(markAt(spots, 1, 1672)).toEqual([3, 1]);
    expect(markAt(spots, 0.5, 1672)[0]).toBe(1);
    expect(markAt([], 0.5, 0)).toEqual([0, 0]);
  });

  it("is found again in a row of another size", () => {
    for (const share of [0, 0.1, 0.33, 0.5, 0.99, 1]) {
      expect(shareAt(spots, markAt(spots, share, 1672), 1672)).toBeCloseTo(share, 10);
    }
    const half = spots.map(({ start }) => ({ start: start / 2, size: 200 }));
    expect(shareAt(half, [2, 0.5], 836)).toBeCloseTo((424 + 100) / 836, 10);
    expect(shareAt([], [2, 0.5], 836)).toBe(0);
  });
});

describe("homeOf", () => {
  const way = { top: 200, start: 800, length: 1200, height: 1600 };
  const seen = {
    box: { start: 200, size: 1600 },
    view: { start: 0, size: 800 },
    offset: 800,
    scroller: null,
    page: document.documentElement,
    from: 1000,
  };

  it("stays with the item while the row is held", () => {
    expect(homeOf(seen, { offset: 1100, way }, { ...way, length: 2000 }, 0.25)).toBe(1300);
    expect(homeOf(seen, { offset: 1100, way }, null, 0.25)).toBe(800);
  });

  it("goes to the item that was swiped to, if that is in sight", () => {
    expect(homeOf(seen, { offset: 700, way: null }, way, 0.5)).toBe(1400);
    expect(homeOf(seen, { offset: 700, way: null }, way, 0)).toBeNull();
    const below = { ...seen, box: { start: 900, size: 1600 } };
    expect(homeOf(below, { offset: 100, way: null }, way, 0.5)).toBeNull();
  });

  it("leaves people alone before and after it", () => {
    for (const offset of [0, 800, 2000, 5000]) {
      expect(homeOf(seen, { offset, way }, { ...way, length: 2000 }, 0)).toBeNull();
      expect(homeOf(seen, { offset, way }, null, 0)).toBeNull();
    }
  });
});
