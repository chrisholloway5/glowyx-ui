import { describe, expect, it } from "vitest";
import {
  bandColor,
  bandWidth,
  foldedLayers,
  foldedShape,
  knownShape,
  pieces,
  reachOf,
} from "./horizon-chart-bands.js";

/** Where a transform of ours puts a height. */
const moved = (transform: string, y: number) => {
  const numbers = (transform.match(/-?[\d.]+/g) ?? []).map(Number);
  return transform.startsWith("matrix")
    ? 200 - y + (numbers[5] as number) - 200
    : y + (numbers[1] as number);
};
/** How much of the row a layer fills upwards, where the shape is at `y`. */
const filled = (transform: string, y: number) =>
  Math.min(100, Math.max(0, 100 - moved(transform, y)));

describe("horizon chart bands", () => {
  it("has round widths that reach the furthest value", () => {
    expect(bandWidth(96, 3)).toBe(40);
    expect(bandWidth(90, 3)).toBe(30);
    expect(bandWidth(0.96, 4)).toBe(0.25);
    expect(bandWidth(0.3, 3)).toBe(0.1);
    expect(bandWidth(1_234_567, 2)).toBe(800_000);
    expect(bandWidth(0, 3)).toBe(1);
    expect(bandWidth(Number.NEGATIVE_INFINITY, 3)).toBe(1);
  });

  it("draws two and a half bands as two full layers and a half", () => {
    const list = pieces([
      { x: 0, y: 2.5 },
      { x: 100, y: 2.5 },
    ]);
    expect(foldedShape(list)).toBe("M0 100L0 -150L100 -150L100 100Z");
    const layers = foldedLayers("red", 2.5, 3, "above");
    expect(layers.map(({ transform }) => filled(transform, -150))).toEqual([100, 100, 50]);
  });

  it("draws only the layers that a row comes to, and none past the last band", () => {
    expect(foldedLayers("red", 0.4, 3, "above")).toHaveLength(1);
    expect(foldedLayers("red", 1, 3, "above")).toHaveLength(1);
    expect(foldedLayers("red", 0, 3, "above")).toHaveLength(0);
    expect(foldedLayers("red", Number.NEGATIVE_INFINITY, 3, "mirror")).toHaveLength(0);
    expect(foldedLayers("red", 9, 3, "above")).toHaveLength(3);
  });

  it("turns what is below the middle over, or hangs it from the top", () => {
    // A band and a half below the middle: the shape goes down to 250.
    const mirrored = foldedLayers("red", 1.5, 2, "mirror");
    expect(mirrored.map(({ transform }) => filled(transform, 250))).toEqual([100, 50]);
    expect(mirrored.map(({ transform }) => moved(transform, 100))).toEqual([100, 200]);
    const hung = foldedLayers("red", 1.5, 2, "offset");
    expect(hung.map(({ transform }) => moved(transform, 100))).toEqual([0, -100]);
    expect(hung.map(({ transform }) => moved(transform, 250))).toEqual([150, 50]);
  });

  it("adds the layers up to the strengths in the key", () => {
    const share = (color: string) => Number(/ ([\d.]+)%/.exec(color)?.[1]) / 100;
    for (const bands of [2, 3, 4] as const) {
      let seen = 0;
      foldedLayers("red", bands, bands, "above").forEach(({ color }, band) => {
        seen += (1 - seen) * share(color);
        expect(seen).toBeCloseTo(share(bandColor("red", band, bands)), 4);
      });
    }
  });

  it("leaves a gap blank, and gives a value between two gaps a width", () => {
    const list = pieces([
      { x: 0, y: 1 },
      { x: 25, y: 0 },
      { x: 50, y: null },
      { x: 75, y: 1 },
      { x: 100, y: null },
    ]);
    expect(list.map((piece) => piece.map(({ x }) => x))).toEqual([
      [0, 25],
      [74.75, 75.25],
    ]);
    expect(knownShape(list)).toBe(
      "polygon(0% 100%,0% 0%,25% 0%,25% 100%,74.75% 100%,74.75% 0%,75.25% 0%,75.25% 100%)",
    );
    expect(pieces([{ x: 50, y: 1 }])[0]?.map(({ x }) => x)).toEqual([46, 54]);
  });

  it("finds the ends of a row", () => {
    expect(reachOf([3, null, -2])).toEqual({ low: -2, high: 3 });
    const { low, high } = reachOf([null]);
    expect(low).toBeGreaterThan(high);
  });
});
