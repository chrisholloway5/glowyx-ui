import { describe, expect, it } from "vitest";
import { linePath, type Ovals, ovalPath } from "./outlines.ts";

const square: Ovals = [
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
];

describe("a box with corners that are wider than high", () => {
  it("has a curve for each of them", () => {
    const half: Ovals = [
      [50, 20],
      [50, 20],
      [0, 0],
      [0, 0],
    ];
    expect(ovalPath([0, 0, 100, 20], half)).toBe(
      "M 0 20 A 50 20 0 0 1 50 0 L 50 0 A 50 20 0 0 1 100 20 L 100 20 L 100 20 L 0 20 L 0 20 L 0 20 Z",
    );
  });

  it("has its line in the middle of its border, and none where the sheet has none", () => {
    const arch: Ovals = [
      [50, 20],
      [50, 20],
      [0, 0],
      [0, 0],
    ];
    expect(linePath([0, 0, 100, 20], arch, [2, 2, 0, 2])).toBe(
      "M 1 20 L 1 20 A 49 19 0 0 1 50 1 L 50 1 A 49 19 0 0 1 99 20 L 99 20",
    );
  });
});

describe("the line around a set of fields", () => {
  it("is broken where its legend stands, and one line from there all the way round", () => {
    expect(linePath([0, 0, 100, 40], square, [2, 2, 2, 2], [10, 40])).toBe(
      "M 40 1 L 99 1 L 99 1 L 99 39 L 99 39 L 1 39 L 1 39 L 1 1 L 1 1 L 10 1",
    );
  });

  it("goes all the way round without one", () => {
    expect(linePath([0, 0, 100, 40], square, [2, 2, 2, 2])).toMatch(/^M 1 1 .* Z$/);
  });
});
