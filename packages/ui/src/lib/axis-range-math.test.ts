import { describe, expect, it } from "vitest";
import { movedBar, nextStep, niceStep, stopAt } from "./axis-range-math.js";

describe("niceStep", () => {
  it("is 1, 2 or 5 times a power of ten, and never more than asked", () => {
    expect([1, 1.9, 2, 4.99, 5, 9.9, 0.03, 700].map(niceStep)).toEqual([
      1, 1, 2, 2, 5, 5, 0.02, 500,
    ]);
  });
});

describe("nextStep", () => {
  it("goes to the next multiple, also from between two", () => {
    expect(nextStep(20, 5, 1)).toBe(25);
    expect(nextStep(22, 5, 1)).toBe(25);
    expect(nextStep(22, 5, -1)).toBe(20);
    expect(nextStep(20, 5, -10)).toBe(-30);
  });

  it("doesn't stumble over the digits of a sum", () => {
    let at = 0;
    for (let i = 0; i < 30; i++) at = nextStep(at, 0.1, 1);
    expect(at).toBe(3);
  });
});

describe("stopAt", () => {
  it("stops at the steps where they are far enough apart", () => {
    expect(stopAt(3.4, { min: 0, max: 10, step: 1, length: 200 })).toBe(3);
  });

  it("takes larger steps where a pixel is more than one", () => {
    // 1000 steps on 200 pixels: every tenth.
    expect(stopAt(433, { min: 0, max: 1000, step: 1, length: 200 })).toBe(430);
  });

  it("reaches both ends of an axis that doesn't end at a step", () => {
    const axis = { min: 3, max: 94, step: 10, length: 200 };
    expect(stopAt(94, axis)).toBe(94);
    expect(stopAt(91, axis)).toBe(90);
    expect(stopAt(3, axis)).toBe(3);
  });
});

describe("movedBar", () => {
  it("keeps its width, and stops at the ends", () => {
    expect(movedBar(20, 30, 0, 100)).toEqual([20, 50]);
    expect(movedBar(90, 30, 0, 100)).toEqual([70, 100]);
    expect(movedBar(-5, 30, 0, 100)).toEqual([0, 30]);
  });
});
