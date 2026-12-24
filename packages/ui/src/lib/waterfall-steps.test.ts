import { describe, expect, it } from "vitest";
import { type WaterfallKind, waterfallSteps } from "./waterfall-steps.js";

const ends = (values: (number | null)[], kinds: WaterfallKind[] = []) =>
  waterfallSteps(values, kinds).map(({ from, to }) => [from, to]);

describe("waterfallSteps", () => {
  it("begins each step where the last one ended, across zero too", () => {
    expect(ends([30, -50, 5])).toEqual([
      [0, 30],
      [30, -20],
      [-20, -15],
    ]);
  });

  it("lets a total set the sum, or show it", () => {
    expect(ends([100, -20, null, 5], ["total", "change", "subtotal"])).toEqual([
      [0, 100],
      [100, 80],
      [80, 80],
      [80, 85],
    ]);
  });

  it("takes a missing step for nothing, and keeps that it is missing", () => {
    const [, missing, after] = waterfallSteps([10, null, 5], []);
    expect(missing).toEqual({ kind: "change", change: null, from: 10, to: 10 });
    expect(after?.to).toBe(15);
  });

  it("tells of a given total that the steps don't come to, and goes on from it", () => {
    const steps = waterfallSteps([100, -20, 90, 10], ["total", "change", "total"]);
    expect(steps[2]).toMatchObject({ to: 90, sum: 80 });
    expect(steps[3]).toMatchObject({ from: 90, to: 100 });
  });

  it("doesn't take the first total or lost bits for a difference", () => {
    const steps = waterfallSteps([0.1, 0.2, -0.3, 0], ["change", "change", "change", "total"]);
    expect(steps[2]?.to).toBe(0);
    expect(steps[3]).not.toHaveProperty("sum");
    expect(waterfallSteps([500], ["total"])[0]).not.toHaveProperty("sum");
  });
});
