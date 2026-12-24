import { describe, expect, it } from "vitest";
import { fit, push, range } from "./dock-lens.js";

const extras = [0.1, 0.4, 1];
const points = Array.from({ length: 121 }, (_, i) => (i - 60) * 5);

describe("push", () => {
  it("leaves the point under the pointer where it is", () => {
    for (const extra of extras) expect(push(0, extra)).toBe(0);
  });

  it("moves both sides away from the pointer by the same", () => {
    for (const d of points) expect(push(-d, 0.4)).toBeCloseTo(-push(d, 0.4), 10);
    expect(push(range, 0.4)).toBeCloseTo(24, 10);
    expect(push(range + 500, 0.4)).toBeCloseTo(24, 10);
  });

  it("keeps the points in order, and nothing smaller than it was", () => {
    for (const extra of extras) {
      points.slice(1).forEach((to, i) => {
        const from = points[i] ?? 0;
        const now = to + push(to, extra) - from - push(from, extra);
        expect(now / (to - from), `${from} to ${to}`).toBeGreaterThanOrEqual(1 - 1e-9);
      });
    }
  });

  it("gives an icon at the pointer nearly all of the growth", () => {
    expect((44 + 2 * push(22, 0.4)) / 44).toBeCloseTo(1.39, 2);
  });
});

describe("fit", () => {
  it("leaves labels alone that have room", () => {
    expect(fit({ at: 500, half: 40 }, undefined, 1000)).toEqual([0, 0]);
    expect(fit({ at: 500, half: 40 }, { at: 600, half: 40 }, 1000)).toEqual([0, 0]);
  });

  it("keeps a label 8 px inside the page at both edges", () => {
    expect(fit({ at: 20, half: 50 }, undefined, 1000)).toEqual([38, 0]);
    expect(fit({ at: 980, half: 50 }, undefined, 1000)).toEqual([-38, 0]);
  });

  it("moves the second label aside, to 4 px from the first", () => {
    expect(fit({ at: 500, half: 40 }, { at: 544, half: 40 }, 1000)).toEqual([0, 40]);
    expect(fit({ at: 500, half: 40 }, { at: 456, half: 40 }, 1000)).toEqual([0, -40]);
  });

  it("moves both where the second one meets the edge of the page", () => {
    expect(fit({ at: 930, half: 40 }, { at: 974, half: 40 }, 1000)).toEqual([-62, -22]);
    expect(fit({ at: 70, half: 40 }, { at: 26, half: 40 }, 1000)).toEqual([62, 22]);
  });
});
