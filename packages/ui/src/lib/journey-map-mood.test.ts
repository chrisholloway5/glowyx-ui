import { describe, expect, it } from "vitest";
import { moodSegments, placeMoods } from "./journey-map-mood.js";

const stages = ["find", "book", "pack", "go"];
const place = (...points: [stage: string, value: number][]) =>
  placeMoods(
    stages,
    points.map(([stage, value]) => ({ stage, value })),
  );

describe("placeMoods", () => {
  it("puts one point in the middle of its stage, and spreads several", () => {
    const moods = place(["find", 2], ["book", -2], ["book", 0]);
    expect(moods.map((points) => points.map(({ at, y }) => [at, y]))).toEqual([
      [[0.5, 10]],
      [
        [1.25, 90],
        [1.75, 50],
      ],
      [],
      [],
    ]);
  });

  it("keeps to the scale, and leaves out what has no number or no stage", () => {
    const moods = place(["find", 9], ["book", -9], ["pack", Number.NaN], ["fly", 1]);
    expect(moods.map((points) => points.map(({ value }) => value))).toEqual([[2], [-2], [], []]);
  });

  it("takes the nearest word, and halfway the stronger one on both sides", () => {
    const words = (...values: number[]) =>
      place(...values.map((value): [string, number] => ["find", value]))[0]?.map(
        ({ word }) => word,
      );
    expect(words(-2, -1.4, -0.5, -0.4, 0)).toEqual([0, 1, 1, 2, 2]);
    expect(words(2, 1.4, 0.5, 0.4)).toEqual([4, 3, 3, 2]);
  });
});

describe("moodSegments", () => {
  it("gives each stage the line through it, which goes on where the one before ends", () => {
    const moods = place(["find", 1], ["book", 0], ["pack", 0], ["go", 0]);
    expect(moodSegments(moods, 0)).toHaveLength(1);
    expect(moodSegments(moods, 1)).toHaveLength(2);
    const [first] = moodSegments(moods, 0);
    const [again] = moodSegments(moods, 1);
    // The same curve, one stage further to the side.
    expect(first).toMatch(/^M50 30C.* 150 50$/);
    expect(again).toMatch(/^M-50 30C.* 50 50$/);
  });

  it("breaks at a stage without a point", () => {
    const moods = place(["find", 1], ["book", 0], ["go", 2]);
    expect(moodSegments(moods, 1)).toHaveLength(1);
    expect(moodSegments(moods, 2)).toEqual([]);
    expect(moodSegments(moods, 3)).toEqual([]);
  });
});
