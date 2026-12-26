import { describe, expect, it } from "vitest";
import { createWheelSteps } from "./clip-feed-wheel.js";

/** All steps for events that come every so many ms. */
function stepsOf(deltas: number[], every: number) {
  const step = createWheelSteps();
  return deltas.map((delta, i) => step(delta, i * every)).reduce<number>((a, b) => a + b, 0);
}
/** A flick on a trackpad: it rises fast and fades for about a second. */
const flick = [
  ...[2, 9, 24, 48, 70],
  ...Array.from({ length: 60 }, (_, i) => Math.round(66 * 0.93 ** i)),
];

describe("createWheelSteps", () => {
  it("makes one step of one notch, in either direction", () => {
    expect(stepsOf([100], 16)).toBe(1);
    expect(stepsOf([-100], 16)).toBe(-1);
  });

  it("makes one step of a whole flick on a trackpad, however long it fades", () => {
    expect(stepsOf(flick, 16)).toBe(1);
  });

  it("makes two of two flicks, also when the first one still fades", () => {
    expect(stepsOf([...flick.slice(0, 40), ...flick], 16)).toBe(2);
  });

  it("goes on while a wheel is turned, one step after the other", () => {
    // 20 notches within a second.
    expect(stepsOf(Array(20).fill(100), 50)).toBe(3);
    // And one for each when they come slowly.
    expect(stepsOf([100, 100, 100], 500)).toBe(3);
  });

  it("doesn't hear a finger that only rests on the trackpad", () => {
    expect(stepsOf([1, 2, 1, 3, 2, 1], 16)).toBe(0);
  });

  it("turns round at once, but not for the small way back at the end of a roll", () => {
    const step = createWheelSteps();
    expect(step(100, 0)).toBe(1);
    expect(step(-4, 80)).toBe(0);
    expect(step(-100, 200)).toBe(-1);
    expect(step(100, 250)).toBe(1);
  });
});
