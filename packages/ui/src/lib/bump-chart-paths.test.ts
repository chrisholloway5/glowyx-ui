import { describe, expect, it } from "vitest";
import { bumpPaths, fadeMask, nearestLine } from "./bump-chart-paths.js";

const line = (...places: (number | null)[]) => ({ upper: places, lower: places });

describe("bumpPaths", () => {
  it("joins what has a place, and leads out and in over the lower edge", () => {
    const paths = bumpPaths([0, 25, 50, 75, 100], line(10, 30, null, 50, 20), "linear", false);
    expect(paths).toEqual({
      line: "M0 10L25 30M75 50L100 20",
      leaves: [{ at: 1, d: "M25 30L50 100" }],
      comes: [{ at: 2, d: "M50 100L75 50" }],
    });
  });

  it("has no line for one place alone, and nothing without any", () => {
    expect(bumpPaths([0], line(10), "level", false)).toEqual({ line: "", leaves: [], comes: [] });
    expect(bumpPaths([0, 100], line(null, null), "level", false).line).toBe("");
  });

  it("closes a ribbon round both of its edges", () => {
    const { line: d } = bumpPaths([0, 100], { upper: [0, 20], lower: [10, 40] }, "linear", true);
    expect(d).toBe("M0 0L100 20L100 40L0 10Z");
  });
});

describe("fadeMask", () => {
  it("is full at the row with a place", () => {
    expect(fadeMask(0, 50)).toBe("linear-gradient(to right, #000 0%, transparent 42.5%)");
    expect(fadeMask(100, 50)).toBe("linear-gradient(to right, transparent 57.5%, #000 100%)");
  });
});

describe("nearestLine", () => {
  const at = (across: number, down: number) => ({ across, down, height: 200, reach: 24 });
  const lines = [line(10, 90), line(90, 10), line(50, null)];

  it("finds the line where it is drawn, between two rows too", () => {
    expect(nearestLine(at(0, 25), [0, 100], lines, "linear")).toBe(0);
    expect(nearestLine(at(25, 60), [0, 100], lines, "linear")).toBe(0);
    expect(nearestLine(at(100, 25), [0, 100], lines, "linear")).toBe(1);
  });

  it("follows one that leaves for half of the way", () => {
    expect(nearestLine(at(20, 100), [0, 100], [lines[2] as never], "linear")).toBe(0);
    expect(nearestLine(at(80, 100), [0, 100], [lines[2] as never], "linear")).toBeNull();
  });

  it("takes a ribbon anywhere on it, and nothing that is far or outside", () => {
    const ribbon = [{ upper: [0, 0], lower: [80, 80] }];
    expect(nearestLine(at(50, 100), [0, 100], ribbon, "level")).toBe(0);
    expect(nearestLine(at(50, 190), [0, 100], ribbon, "level")).toBeNull();
    expect(nearestLine(at(50, 201), [0, 100], [line(100, 100)], "level")).toBeNull();
    expect(nearestLine(at(50, 10), [], [], "level")).toBeNull();
  });
});
