import { describe, expect, it } from "vitest";
import {
  type Box,
  type BoxHandle,
  clampBox,
  fitBox,
  moveBox,
  resizeBox,
  turnedSize,
} from "./box-geometry.js";

const handles: BoxHandle[] = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
const bounds = { x: 0, y: 0, width: 400, height: 300 };
const box: Box = { x: 100, y: 90, width: 160, height: 120 };
const right = ({ x, width }: Box) => x + width;
const bottom = ({ y, height }: Box) => y + height;

/** The sides opposite the handle, which must not move. */
function heldSides(handle: BoxHandle, of: Box): number[] {
  const sides: number[] = [];
  if (handle.includes("e")) sides.push(of.x);
  if (handle.includes("w")) sides.push(right(of));
  if (handle.includes("s")) sides.push(of.y);
  if (handle.includes("n")) sides.push(bottom(of));
  return sides;
}

const pulls = [-1000, -37, 0, 12.5, 1000].flatMap((dx) =>
  [-1000, -20, 0, 33.3, 1000].map((dy) => [dx, dy] as const),
);

describe("clampBox", () => {
  it("pulls a box in at each side, and cuts one that is too large", () => {
    expect(clampBox({ ...box, x: -20, y: 290 }, bounds)).toEqual({ ...box, x: 0, y: 180 });
    expect(clampBox({ x: 50, y: 50, width: 900, height: 900 }, bounds)).toEqual(bounds);
  });

  it("takes bounds that don't start at 0", () => {
    const inner = { x: 50, y: 60, width: 200, height: 200 };
    expect(clampBox({ x: 0, y: 0, width: 10, height: 10 }, inner)).toMatchObject({ x: 50, y: 60 });
  });
});

describe("moveBox", () => {
  it("moves, and stops at the bounds with its size kept", () => {
    expect(moveBox(box, 10, -5, bounds)).toEqual({ ...box, x: 110, y: 85 });
    expect(moveBox(box, 999, -999, bounds)).toEqual({ ...box, x: 240, y: 0 });
  });

  it("is the same box after going there and back", () => {
    const small = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };
    const one = { width: 1, height: 1 };
    expect(moveBox(moveBox(small, 0.2, 0.1, one), -0.2, -0.1, one)).toEqual(small);
  });
});

describe("resizeBox", () => {
  it("drags each side with the pointer", () => {
    expect(resizeBox(box, "se", 10, 20, { bounds })).toEqual({ ...box, width: 170, height: 140 });
    expect(resizeBox(box, "nw", 10, 20, { bounds })).toEqual({
      x: 110,
      y: 110,
      width: 150,
      height: 100,
    });
    expect(resizeBox(box, "e", 10, 20, { bounds })).toEqual({ ...box, width: 170 });
  });

  it.each(handles)("holds the opposite side and the limits at %s", (handle) => {
    for (const ratio of [undefined, 4 / 3, 0.7]) {
      for (const [dx, dy] of pulls) {
        const next = resizeBox(box, handle, dx, dy, {
          bounds,
          ratio,
          minWidth: 40,
          minHeight: 40,
          maxWidth: 260,
        });
        const held = heldSides(handle, next);
        heldSides(handle, box).forEach((side, i) => {
          expect(held[i]).toBeCloseTo(side, 5);
        });
        expect(next.x).toBeGreaterThanOrEqual(0);
        expect(next.y).toBeGreaterThanOrEqual(0);
        expect(right(next)).toBeLessThanOrEqual(400 + 1e-5);
        expect(bottom(next)).toBeLessThanOrEqual(300 + 1e-5);
        expect(Math.min(next.width, next.height)).toBeGreaterThanOrEqual(40 - 1e-5);
        expect(next.width).toBeLessThanOrEqual(260 + 1e-5);
        if (ratio) expect(next.width / next.height).toBeCloseTo(ratio, 4);
      }
    }
  });

  it("stops at the smallest size when dragged past the opposite side", () => {
    expect(resizeBox(box, "w", 500, 0, { bounds, minWidth: 30 })).toEqual({
      ...box,
      x: 230,
      width: 30,
    });
    expect(resizeBox(box, "e", -500, 0, { bounds })).toEqual({ ...box, width: 0 });
  });

  it("lets the bounds win over the smallest size", () => {
    const small = { width: 50, height: 50 };
    const at = { x: 0, y: 0, width: 50, height: 50 };
    expect(resizeBox(at, "se", 0, 0, { bounds: small, minWidth: 80, minHeight: 80 })).toEqual(at);
  });

  it("lets the first limit decide both sides of a ratio", () => {
    // 110 px to the bottom: the height is met first, though there is width left.
    const square = { x: 100, y: 190, width: 50, height: 50 };
    expect(resizeBox(square, "se", 900, 900, { bounds, ratio: 1 })).toEqual({
      ...square,
      width: 110,
      height: 110,
    });
  });

  it("grows a ratio evenly from a side, and on the free side when one edge is met", () => {
    const middle = { x: 100, y: 100, width: 100, height: 100 };
    expect(resizeBox(middle, "e", 20, 0, { bounds, ratio: 1 })).toEqual({
      x: 100,
      y: 90,
      width: 120,
      height: 120,
    });
    expect(resizeBox({ ...middle, y: 0 }, "e", 20, 0, { bounds, ratio: 1 })).toMatchObject({
      y: 0,
      height: 120,
    });
  });

  it("is the same box after going there and back", () => {
    for (const handle of handles) {
      const there = resizeBox(box, handle, 7.7, 3.3, { bounds });
      expect(resizeBox(there, handle, -7.7, -3.3, { bounds })).toEqual(box);
    }
  });

  it("takes a ratio that isn't one for none", () => {
    expect(resizeBox(box, "e", 10, 0, { bounds, ratio: Number.NaN })).toEqual({
      ...box,
      width: 170,
    });
  });
});

describe("fitBox", () => {
  it("is as large as it can be, in the middle", () => {
    expect(fitBox(1, bounds)).toEqual({ x: 50, y: 0, width: 300, height: 300 });
    expect(fitBox(4, bounds)).toEqual({ x: 0, y: 100, width: 400, height: 100 });
  });

  it("is all there is when there is no ratio yet", () => {
    expect(fitBox(0 / 0, bounds)).toEqual(bounds);
  });
});

describe("turnedSize", () => {
  it("swaps the sides at a quarter turn, exactly", () => {
    expect(turnedSize(400, 300, 90)).toEqual({ width: 300, height: 400 });
    expect(turnedSize(400, 300, -270)).toEqual({ width: 300, height: 400 });
    expect(turnedSize(400, 300, 180)).toEqual({ width: 400, height: 300 });
  });

  it("holds the whole picture in between", () => {
    const { width, height } = turnedSize(100, 100, 45);
    expect(width).toBeCloseTo(Math.SQRT2 * 100, 5);
    expect(height).toBe(width);
  });
});
