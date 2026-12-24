import { describe, expect, it } from "vitest";
import { type Box, turnedSize } from "./box-geometry.js";
import {
  type CropLimits,
  carryCrop,
  dragCrop,
  firstCrop,
  fitCrop,
  fits,
  largestCrop,
  normalTurn,
  type Pose,
  shapeCrop,
  smallestCrop,
  wholeCrop,
  zoomCrop,
  zoomOf,
} from "./crop-geometry.js";

const size = { width: 1200, height: 800 };
const limits = (more: Partial<CropLimits> = {}): CropLimits => ({
  ratio: null,
  minWidth: 1,
  minHeight: 1,
  maxZoom: 5,
  ...more,
});
const straight: Pose = { rotation: 0, flip: { x: false, y: false } };
const turned = (rotation: number): Pose => ({ ...straight, rotation });
const near = (box: Box) =>
  Object.fromEntries(Object.entries(box).map(([key, value]) => [key, expect.closeTo(value, 2)]));

/** Whether each corner of the box is on the picture, worked out one by one. */
function hasNoEmptyCorner(crop: Box, rotation: number): boolean {
  const angle = (-rotation * Math.PI) / 180;
  const seen = turnedSize(size.width, size.height, rotation);
  return [0, 1].every((right) =>
    [0, 1].every((bottom) => {
      const x = crop.x + right * crop.width - seen.width / 2;
      const y = crop.y + bottom * crop.height - seen.height / 2;
      return (
        Math.abs(x * Math.cos(angle) - y * Math.sin(angle)) <= size.width / 2 + 0.01 &&
        Math.abs(x * Math.sin(angle) + y * Math.cos(angle)) <= size.height / 2 + 0.01
      );
    }),
  );
}

describe("a crop on a turned picture", () => {
  it("begins as the largest one in the middle", () => {
    expect(firstCrop(size, 0, limits())).toEqual({ x: 0, y: 0, width: 1200, height: 800 });
    expect(firstCrop(size, 0, limits({ ratio: 1 }))).toEqual({
      x: 200,
      y: 0,
      width: 800,
      height: 800,
    });
    expect(firstCrop(size, 90, limits())).toEqual({ x: 0, y: 0, width: 800, height: 1200 });
  });

  it("never holds an empty corner, whatever is asked for", () => {
    const wild: Box[] = [
      { x: -500, y: 900, width: 700, height: 100 },
      { x: 0, y: 0, width: 5000, height: 5000 },
      { x: 1100, y: 0, width: 300, height: 700 },
      { x: 0, y: 0, width: 0, height: Number.NaN },
    ];
    for (let rotation = -180; rotation < 180; rotation += 17) {
      for (const ratio of [null, 1, 3, 9 / 16]) {
        for (const box of wild) {
          const crop = fitCrop(box, size, rotation, limits({ ratio }));
          const what = `${rotation} ${ratio} ${JSON.stringify(crop)}`;
          expect(hasNoEmptyCorner(crop, rotation), what).toBe(true);
          expect(fits(crop, size, rotation), what).toBe(true);
          if (ratio) expect(crop.width / crop.height).toBeCloseTo(ratio, 3);
        }
      }
    }
  });

  it("leaves alone a crop that is fine", () => {
    const crop = { x: 300, y: 200, width: 400, height: 300 };
    expect(fitCrop(crop, size, 0, limits())).toEqual(crop);
  });
});

describe("turning and flipping", () => {
  it("comes back to the crop it had, also from the largest one", () => {
    for (const crop of [
      firstCrop(size, 0, limits({ ratio: 1 })),
      { x: 400, y: 250, width: 300, height: 300 },
    ]) {
      const there = carryCrop(crop, straight, turned(20), size, limits({ ratio: 1 }));
      expect(hasNoEmptyCorner(there, 20)).toBe(true);
      const back = carryCrop(there, turned(20), straight, size, limits({ ratio: 1 }));
      expect(back).toEqual(near(crop));
    }
  });

  it("keeps the same part of the picture at a quarter turn, and lays a free crop down", () => {
    // Top left of the picture, which a quarter turn clockwise brings to the top right.
    const crop = { x: 0, y: 0, width: 300, height: 200 };
    expect(carryCrop(crop, straight, turned(90), size, limits())).toEqual(
      near({ x: 600, y: 0, width: 200, height: 300 }),
    );
  });

  it("mirrors the crop with its picture", () => {
    const crop = { x: 0, y: 0, width: 300, height: 200 };
    const flipped = { rotation: 0, flip: { x: true, y: false } };
    expect(carryCrop(crop, straight, flipped, size, limits())).toEqual(
      near({ x: 900, y: 0, width: 300, height: 200 }),
    );
  });

  it("counts a turn from -180 to 180", () => {
    expect([270, -90, 180, -180, 360, 450].map(normalTurn)).toEqual([-90, -90, 180, 180, 0, 90]);
  });
});

describe("zoom and limits", () => {
  it("is 1 for the largest crop, and keeps the place it is asked to keep", () => {
    const whole = firstCrop(size, 0, limits({ ratio: 1 }));
    expect(zoomOf(whole, size, 0)).toBe(1);
    const middle = zoomCrop(whole, 2, size, 0, limits({ ratio: 1 }));
    expect(middle).toEqual(near({ x: 400, y: 200, width: 400, height: 400 }));
    const corner = zoomCrop(whole, 2, size, 0, limits({ ratio: 1 }), { x: 0, y: 1 });
    expect(corner).toEqual(near({ x: 200, y: 400, width: 400, height: 400 }));
  });

  it("stops at the pixels the result needs, or at the largest zoom", () => {
    const whole = firstCrop(size, 0, limits({ ratio: 1 }));
    const byPixels = limits({ ratio: 1, minWidth: 500 });
    expect(zoomCrop(whole, 99, size, 0, byPixels).width).toBe(500);
    expect(smallestCrop(size, 0, byPixels).byPixels).toBe(true);
    expect(zoomCrop(whole, 99, size, 0, limits({ ratio: 1 })).width).toBe(160);
    expect(smallestCrop(size, 0, limits({ ratio: 1 })).byPixels).toBe(false);
    // A picture with fewer pixels than asked for gives all it has.
    expect(smallestCrop(size, 0, limits({ ratio: 1, minHeight: 2000 })).width).toBe(800);
  });

  it("changes the ratio round the same middle, and comes back", () => {
    const square = { x: 500, y: 300, width: 200, height: 200 };
    const wide = shapeCrop(square, size, 0, limits({ ratio: 2 }));
    expect(wide.width / wide.height).toBeCloseTo(2);
    expect(wide.x + wide.width / 2).toBeCloseTo(600);
    expect(shapeCrop(wide, size, 0, limits({ ratio: 1 }))).toEqual(near(square));
  });
});

describe("dragging a handle", () => {
  it("keeps the opposite corner, and slides along the edge of a turned picture", () => {
    const crop = { x: 500, y: 400, width: 200, height: 200 };
    expect(dragCrop(crop, "se", 100, 50, size, 0, limits())).toEqual({
      x: 500,
      y: 400,
      width: 300,
      height: 250,
    });
    for (const handle of ["nw", "ne", "se", "sw", "n", "e"] as const) {
      const start = fitCrop(crop, size, 25, limits());
      const far = dragCrop(start, handle, 3000, -3000, size, 25, limits());
      expect(hasNoEmptyCorner(far, 25), handle).toBe(true);
      const fixedX = handle.includes("w") ? start.x + start.width : start.x;
      expect(handle.includes("w") ? far.x + far.width : far.x).toBeCloseTo(fixedX, 3);
    }
    const slid = dragCrop(fitCrop(crop, size, 25, limits()), "e", 3000, 0, size, 25, limits());
    expect(slid.width).toBeGreaterThan(200);
  });

  it("stops at the smallest size", () => {
    const crop = { x: 500, y: 400, width: 300, height: 300 };
    const small = dragCrop(
      crop,
      "se",
      -900,
      -900,
      size,
      0,
      limits({ minWidth: 200, minHeight: 250 }),
    );
    expect(small).toEqual({ x: 500, y: 400, width: 200, height: 250 });
  });
});

it("gives whole pixels inside the picture", () => {
  const crop = { x: 0.4, y: 0.6, width: 1199.6, height: 799.7 };
  expect(wholeCrop(crop, size, 0)).toEqual({ x: 0, y: 0, width: 1200, height: 800 });
  expect(largestCrop(size, 0, 1.5)).toEqual({ width: 1200, height: 800 });
});
