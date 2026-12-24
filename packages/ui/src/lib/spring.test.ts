import { describe, expect, it } from "vitest";
import { createSpring, type SpringOptions, springSettled, stepSpring } from "./spring.js";

/** Where a spring from 0 to 100 is after so many frames of so many seconds each. */
function after(frames: number, delta: number, options?: SpringOptions) {
  const spring = createSpring(0);
  for (let i = 0; i < frames; i++) stepSpring(spring, 100, delta, options);
  return spring;
}

describe("stepSpring", () => {
  it.each([{}, { damping: 0.5 }, { rate: 60 }])(
    "ends in the same place at every frame rate: %o",
    (options) => {
      const slow = after(7, 0.016, options);
      const fast = after(16, 0.007, options);
      expect(Math.abs(slow.x - fast.x)).toBeLessThan(0.5);
    },
  );

  it("is within 5% after a quarter of a second at the default rate", () => {
    const { x } = after(15, 1 / 60);
    expect(x).toBeGreaterThan(95);
    expect(x).toBeLessThan(97);
  });

  it("passes the target with less damping, and never with 1", () => {
    const furthest = (damping: number) => {
      const spring = createSpring(0);
      let most = 0;
      for (let i = 0; i < 120; i++) {
        stepSpring(spring, 100, 1 / 60, { damping });
        most = Math.max(most, spring.x);
      }
      return most;
    };
    expect(furthest(1)).toBeLessThanOrEqual(100);
    expect(furthest(0.5)).toBeGreaterThan(110);
  });

  it("moves on by one slow frame at most when a tab comes back", () => {
    expect(after(1, 2)).toEqual(after(1, 0.05));
    expect(after(1, 2).x).toBeLessThan(100);
  });

  it("holds a very stiff and a very damped one", () => {
    expect(after(60, 0.05, { rate: 1000 }).x).toBeCloseTo(100);
    expect(after(400, 0.05, { damping: 12 }).x).toBeCloseTo(100, 0);
  });

  it("goes on with the speed it is given", () => {
    const thrown = { x: 0, v: 900 };
    stepSpring(thrown, 0, 1 / 60);
    expect(thrown.x).toBeGreaterThan(5);
  });

  it("stays where it is without a target or without time", () => {
    const spring = { x: 5, v: 3 };
    stepSpring(spring, Number.NaN, 0.016);
    stepSpring(spring, Number.POSITIVE_INFINITY, 0.016);
    stepSpring(spring, 100, 0);
    stepSpring(spring, 100, -1);
    stepSpring(spring, 100, Number.NaN);
    expect(spring).toEqual({ x: 5, v: 3 });
  });
});

describe("springSettled", () => {
  it("puts it on the target exactly", () => {
    const spring = createSpring(0);
    let frames = 0;
    while (!springSettled(spring, 7) && frames < 200) {
      stepSpring(spring, 7, 1 / 60);
      frames++;
    }
    expect(spring).toEqual({ x: 7, v: 0 });
    expect(frames).toBeLessThan(60);
  });

  it("isn't at rest while it is away or flies past", () => {
    const away = { x: 6.8, v: 0 };
    const past = { x: 7, v: 50 };
    expect([springSettled(away, 7), springSettled(past, 7)]).toEqual([false, false]);
    expect([away, past]).toEqual([
      { x: 6.8, v: 0 },
      { x: 7, v: 50 },
    ]);
    expect(springSettled(away, 7, { near: 0.5 })).toBe(true);
    expect(springSettled(past, 7, { slow: 60 })).toBe(true);
  });

  it("keeps nobody waiting for a target that isn't a number", () => {
    const spring = { x: 5, v: 0 };
    expect(springSettled(spring, Number.NaN)).toBe(true);
    expect(spring.x).toBe(5);
  });
});
