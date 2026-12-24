import { describe, expect, it } from "vitest";
import {
  agoTicks,
  headOf,
  inOrder,
  nearestTo,
  restingLag,
  startClock,
  tellClock,
  turnClock,
  usualStep,
} from "./live-chart-math.js";

describe("inOrder", () => {
  it("puts late rows in their place, drops those without a time, and forgets the oldest", () => {
    const rows = [{ at: 1 }, { at: 3 }, { at: null }, { at: 2 }];
    expect(inOrder(rows, (row) => row.at).times).toEqual([1, 2, 3]);
    expect(inOrder(rows, (row) => row.at, 2).rows).toEqual([{ at: 2 }, { at: 3 }]);
  });
});

describe("usualStep", () => {
  it("isn't moved by a gap", () => {
    const times = Array.from({ length: 20 }, (_, i) => i * 1000 + (i > 9 ? 60_000 : 0));
    expect(usualStep(times)).toBe(1000);
    expect(usualStep([5])).toBe(0);
  });
});

describe("restingLag", () => {
  it("waits for two steps of a smooth line and one of a straight one, within a quarter of the window", () => {
    expect(restingLag(100, true, 60_000)).toBe(1000);
    expect(restingLag(2000, true, 60_000)).toBeGreaterThan(4000);
    expect(restingLag(2000, false, 60_000)).toBeLessThan(3000);
    expect(restingLag(60_000, true, 60_000)).toBe(15_000);
  });
});

describe("agoTicks", () => {
  it("counts back in round steps", () => {
    expect(agoTicks(60_000).map(({ amount }) => amount)).toEqual([-60, -45, -30, -15, -0]);
    expect(agoTicks(600_000)[0]).toEqual({ ago: 600_000, amount: -5 * 2, unit: "minute" });
    expect(agoTicks(3_600_000 * 200).length).toBeLessThanOrEqual(6);
  });
});

describe("headOf", () => {
  const line = [
    { x: 0, y: 10 },
    { x: 10, y: 30 },
    { x: 20, y: 20 },
    { x: 30, y: 50 },
  ];

  it("finds the place on the line, and stays at the last point", () => {
    expect(headOf(line, 5, "linear")).toEqual({ x: 5, y: 20 });
    expect(headOf(line, 10, "smooth")?.y).toBeCloseTo(30);
    expect(headOf(line, 90, "smooth")).toEqual({ x: 30, y: 50 });
    expect(headOf(line, -1, "smooth")).toBeNull();
  });

  it("waits at the edge of a gap", () => {
    const [a, b, c, d] = line;
    expect(headOf([a, b, null, c, d] as typeof line, 15, "smooth")).toEqual({ x: 10, y: 30 });
  });

  it("isn't moved by a new point, two steps behind it", () => {
    const before = [3, 11, 14.9].map((x) => headOf(line.slice(0, 3), x, "smooth")?.y);
    const after = [3, 11, 14.9].map((x) => headOf(line, x, "smooth")?.y);
    expect(after[0]).toBe(before[0]);
    // On the last piece it is.
    expect(after[1]).not.toBe(before[1]);
  });
});

describe("nearestTo", () => {
  it("takes the nearer of the two around it, and never one after a gap", () => {
    const line = [{ x: 0 }, { x: 10 }, null, { x: 20 }];
    expect(nearestTo(line, 7)).toEqual({ x: 10 });
    expect(nearestTo(line, 4)).toEqual({ x: 0 });
    expect(nearestTo(line, 19)).toEqual({ x: 10 });
    expect(nearestTo(line, 50)).toEqual({ x: 20 });
    expect(nearestTo(line, -1)).toBeNull();
  });
});

describe("the clock", () => {
  const rules = { lag: 2000, staleAfter: 10_000, span: 60_000 };

  it("goes at one pace while rows come unevenly", () => {
    const clock = startClock(100_000, 0, rules.lag);
    expect(clock.time).toBe(98_000);
    let last = clock.time;
    for (let now = 16; now < 20_000; now += 16) {
      // One a second, each up to 400 ms on its way.
      const second = Math.floor((now - ((now * 7) % 400)) / 1000);
      tellClock(clock, Math.max(clock.newest, 100_000 + second * 1000), now);
      const time = turnClock(clock, now, 0.016, rules);
      expect(time - last).toBeGreaterThan(10);
      expect(time - last).toBeLessThan(22);
      last = time;
    }
  });

  it("stands still when nothing comes, and goes on with the next row", () => {
    const clock = startClock(100_000, 0, rules.lag);
    expect(turnClock(clock, 50_000, 0.016, rules)).toBe(108_000);
    tellClock(clock, 150_000, 50_000);
    expect(turnClock(clock, 50_000, 0.016, rules)).toBe(148_000);
  });
});
