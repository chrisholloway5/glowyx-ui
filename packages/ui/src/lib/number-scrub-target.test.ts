import { describe, expect, it } from "vitest";
import { type NumberScrubTarget, scrubDetails, stepOf, stepped } from "./number-scrub-target.js";

const target = (limits: Partial<NumberScrubTarget> = {}): NumberScrubTarget => ({
  value: null,
  change: () => {},
  commit: () => {},
  ...limits,
});
const keys = { altKey: false, shiftKey: false };

describe("stepped", () => {
  it.each([
    [0.1, 0.1, 2, 0.3],
    [1.25, 0.5, 1, 1.75],
    [10, 10, -3, -20],
    [0, 1e-7, 3, 3e-7],
    [1e21, 1, 1, 1e21],
  ])("goes from %d by %d, %d times, to %d", (from, by, steps, result) => {
    expect(stepped(target(), from, by, steps)).toBe(result);
  });

  it("stays within the limits", () => {
    expect(stepped(target({ min: 0, max: 100 }), 95, 10, 1)).toBe(100);
    expect(stepped(target({ min: 0, max: 100 }), 5, 10, -1)).toBe(0);
  });
});

describe("stepOf", () => {
  it("follows the keys that are held", () => {
    expect(stepOf(target(), keys)).toBe(1);
    expect(stepOf(target({ step: "any" }), keys)).toBe(1);
    expect(stepOf(target({ step: 5, largeStep: 50 }), { ...keys, shiftKey: true })).toBe(50);
    expect(stepOf(target({ smallStep: 0.5 }), { ...keys, altKey: true })).toBe(0.5);
  });
});

describe("scrubDetails", () => {
  it("can be called off, as Base UI's can", () => {
    const details = scrubDetails(new Event("pointermove"));
    expect(details.reason).toBe("scrub");
    expect(details.isCanceled).toBe(false);
    details.cancel();
    expect(details.isCanceled).toBe(true);
  });
});
