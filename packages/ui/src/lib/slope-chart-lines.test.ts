import { describe, expect, it } from "vitest";
import {
  keptLabels,
  nearestSlope,
  slopeMiddle,
  slopePaths,
  spreadKept,
} from "./slope-chart-lines.js";

const xs = [0, 50, 100];

describe("slopePaths", () => {
  it("draws what passes over an axis without a value apart from the rest", () => {
    expect(slopePaths(xs, [10, 20, 40])).toEqual({ solid: "M0 10L50 20M50 20L100 40", dashed: "" });
    expect(slopePaths(xs, [10, null, 40])).toEqual({ solid: "", dashed: "M0 10L100 40" });
  });

  it("stops at the last value", () => {
    expect(slopePaths(xs, [10, 20, null])).toEqual({ solid: "M0 10L50 20", dashed: "" });
    expect(slopePaths(xs, [null, 20, null])).toEqual({ solid: "", dashed: "" });
  });
});

describe("slopeMiddle", () => {
  it("lies on the line, halfway between its ends", () => {
    expect(slopeMiddle(xs, [10, 20, 40])).toEqual({ x: 50, y: 20 });
    expect(slopeMiddle(xs, [10, null, 40])).toEqual({ x: 50, y: 25 });
    expect(slopeMiddle(xs, [null, 20, 40])).toEqual({ x: 75, y: 30 });
    expect(slopeMiddle(xs, [null, 20, null])).toEqual({ x: 50, y: 20 });
    expect(slopeMiddle(xs, [null, null, null])).toBeNull();
  });
});

describe("nearestSlope", () => {
  const size = { width: 100, height: 1000 };
  const steep = [100, 0];
  const flat = [5, 5];

  it("measures across the line, and not to its ends or straight down", () => {
    // 10px beside the steep line at mid height, which is 100px above or below it.
    expect(nearestSlope({ ...size, x: 60, y: 500 }, [0, 100], [steep, flat])).toBe(0);
    expect(nearestSlope({ ...size, x: 50, y: 60 }, [0, 100], [steep, flat])).toBe(1);
  });

  it("answers nothing where no line is near, and finds a single dot", () => {
    expect(nearestSlope({ ...size, x: 50, y: 900 }, [0, 100], [flat])).toBeNull();
    expect(nearestSlope({ ...size, x: 4, y: 905 }, [0, 100], [flat, [90, null]])).toBe(1);
  });
});

describe("keptLabels", () => {
  it("keeps the weightiest that have room, and always one", () => {
    expect([...keptLabels([16, 16, 16, 16], [1, 9, 3, 5], 40)].sort()).toEqual([1, 3]);
    expect([
      ...keptLabels([16, 16], [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY], 0),
    ]).toEqual([0]);
  });

  it("lets a low one stay where a high one has no room", () => {
    expect([...keptLabels([16, 32, 16], [3, 2, 1], 40)].sort()).toEqual([0, 2]);
  });
});

describe("spreadKept", () => {
  it("moves those that are kept apart, and leaves the others where they are", () => {
    expect(spreadKept([50, 51, 50], [16, 16, 16], new Set([0, 2]), 100)).toEqual([42, 51, 58]);
  });
});
