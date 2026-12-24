import { describe, expect, it } from "vitest";
import { moveThumb, sliderMath, sliderPoint } from "./slider-math.js";

const even = { min: 0, max: 100, step: 1, largeStep: 10, scale: undefined, stops: [] };
const prices = {
  ...even,
  min: 10,
  max: 100_000,
  step: 10,
  scale: [10, 100, 1_000, 10_000, 100_000],
};

describe("sliderMath", () => {
  it("places the stops of a scale at equal distances, and goes evenly between them", () => {
    const { position, atPosition } = sliderMath(prices);
    expect(prices.scale.map(position)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(position(55_000)).toBe(0.875);
    expect(atPosition(0.875)).toBe(55_000);
    expect([atPosition(-1), atPosition(2)]).toEqual([10, 100_000]);
  });

  it("takes functions for a scale", () => {
    const { position, atPosition } = sliderMath({
      ...even,
      scale: { toValue: (at) => at ** 2 * 100, toPosition: (value) => Math.sqrt(value / 100) },
    });
    expect(position(25)).toBe(0.5);
    expect(atPosition(0.5)).toBe(25);
  });

  it("moves by round values on an uneven scale, and never stands still before an end", () => {
    const { byKey } = sliderMath(prices);
    expect(byKey(10, 1, false)).toBe(20);
    expect(byKey(1_000, 1, false)).toBe(1_500);
    expect(byKey(1_230, 1, false)).toBe(1_500);
    expect(byKey(1_230, -1, false)).toBe(1_000);
    expect(byKey(20_000, 1, false)).toBe(25_000);
    expect(byKey(20_000, 1, true)).toBe(50_000);
    let value = 10;
    let presses = 0;
    for (; value < 100_000 && presses < 500; presses++) {
      const next = byKey(value, 1, false);
      expect(next).toBeGreaterThan(value);
      value = next;
    }
    expect(value).toBe(100_000);
    expect(presses).toBeLessThan(120);
  });

  it("gives a pointer round values, not every single one", () => {
    const { atPosition } = sliderMath(prices);
    expect(atPosition(0.8012) % 500).toBe(0);
  });

  it("stops at the marks only, whatever lies between them", () => {
    const { nearest, byKey, atPosition } = sliderMath({
      ...even,
      max: 1_000,
      stops: [0, 128, 256, 1_000],
    });
    expect([60, 70, 200, 700].map(nearest)).toEqual([0, 128, 256, 1_000]);
    expect(byKey(128, 1, false)).toBe(256);
    expect(byKey(128, -1, false)).toBe(0);
    expect(byKey(1_000, 1, true)).toBe(1_000);
    expect(byKey(200, 1, false)).toBe(256);
    expect(atPosition(0.9)).toBe(1_000);
  });

  it("counts so finely that an input can hold each mark and each step", () => {
    const { fine } = sliderMath({ ...even, step: 5, stops: [0, 12.5, 100] });
    expect(Number.isInteger(Number((5 / fine).toFixed(6)))).toBe(true);
    expect(Number.isInteger(Number((12.5 / fine).toFixed(6)))).toBe(true);
    expect(sliderMath(even).fine).toBe(1);
  });

  it("rounds to a step without the dust of binary fractions", () => {
    const { nearest, byKey } = sliderMath({ ...even, max: 1, step: 0.1 });
    expect(nearest(0.31)).toBe(0.3);
    expect(byKey(0.2, 1, false)).toBe(0.3);
  });

  it("comes to an end with limits and steps that make no sense", () => {
    expect(sliderMath({ ...prices, min: 10, max: 10 }).position(10)).toBe(0);
    expect(sliderMath({ ...prices, step: 0 }).byKey(1_000, 1, false)).toBeGreaterThan(1_000);
  });
});

describe("moveThumb", () => {
  const limits = { min: 0, max: 100, gap: 5 };
  it("pushes the others along, or stops before them", () => {
    expect(moveThumb([20, 40, 60], 0, 58, { ...limits, push: true })).toEqual([58, 63, 68]);
    expect(moveThumb([20, 40], 1, 3, { ...limits, push: true })).toEqual([0, 5]);
    expect(moveThumb([20, 40], 0, 90, { ...limits, push: false })).toEqual([35, 40]);
    expect(moveThumb([20], 0, 120, { ...limits, push: false })).toEqual([100]);
  });
});

it("keeps a thumb inside the track at both ends", () => {
  expect(sliderPoint(0.5)).toBe(
    "calc(var(--glowyx-slider-inset) + (100% - 2 * var(--glowyx-slider-inset)) * 0.5)",
  );
});
