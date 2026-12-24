import { describe, expect, it } from "vitest";
import { fitNumbers, moveLabels, secondScale } from "./linear-gauge-layout.js";

describe("fitNumbers", () => {
  it("shows all numbers where they fit, and else the ends first", () => {
    const at = [0, 0.25, 0.5, 0.75, 1];
    expect(
      fitNumbers(
        at,
        at.map(() => 1),
        [16],
      ),
    ).toEqual([0, 0, 0, 0, 0]);
    // Five of 5rem need more than 16rem, and find room in 32.
    expect(
      fitNumbers(
        at,
        at.map(() => 5),
        [16, 32],
      ),
    ).toEqual([0, 1, 0, 1, 0]);
    expect(
      fitNumbers(
        at,
        at.map(() => 12),
        [16],
      ),
    ).toEqual([0, null, null, null, null]);
  });

  it("copes with places that aren't even, and with none", () => {
    expect(fitNumbers([0, 0.02, 1], [2, 2, 2], [16])).toEqual([0, null, 0]);
    expect(fitNumbers([], [], [16])).toEqual([]);
  });
});

describe("moveLabels", () => {
  it("leaves labels over their pointers while there is room", () => {
    expect(moveLabels([0.2, 0.8], 4, 16)).toEqual([0, 0]);
  });

  it("moves close ones apart evenly, on a longer scale too", () => {
    const at = [0.5, 0.52, 0.55];
    const moves = moveLabels(at, 4, 16);
    for (const extent of [16, 40]) {
      const middles = at.map((place, i) => place * extent + (moves[i] as number));
      for (let i = 1; i < middles.length; i++) {
        expect((middles[i] as number) - (middles[i - 1] as number)).toBeGreaterThanOrEqual(3.99);
      }
    }
  });

  it("keeps them inside both ends", () => {
    const moves = moveLabels([0, 0.01, 1], 4, 16);
    expect(moves).toEqual([2, 5.84, -2]);
  });
});

describe("secondScale", () => {
  const celsius = { min: 0, max: 40, ticks: 5, marks: [{ value: 37, at: 0.925 }] };

  it("has round numbers of its own", () => {
    const { ends, marks, of } = secondScale(celsius, { factor: 1.8, offset: 32 });
    expect(ends).toEqual([32, 104]);
    expect(marks.map(({ value }) => value)).toEqual([40, 60, 80, 100]);
    expect(of(37)).toBeCloseTo(98.6);
  });

  it("turns round where the other unit counts down", () => {
    const { marks } = secondScale(celsius, { factor: -1, offset: 40 });
    expect(marks[0]).toEqual({ value: 0, at: 1 });
  });

  it("keeps the marks that somebody chose", () => {
    const { marks } = secondScale({ ...celsius, ticks: [37] }, { factor: 2, offset: 0 });
    expect(marks).toEqual([{ value: 74, at: 0.925 }]);
  });

  it("has no marks without another unit", () => {
    expect(secondScale(celsius, undefined).marks).toEqual([]);
  });
});
