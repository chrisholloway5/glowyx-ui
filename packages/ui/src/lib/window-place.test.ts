import { describe, expect, it } from "vitest";
import {
  cascadePlace,
  fitWindow,
  keepInside,
  placeInCorner,
  type WindowCorner,
} from "./window-place.js";

const room = { width: 800, height: 600 };
const size = { width: 300, height: 200 };
const min = { width: 240, height: 160 };

describe("fitWindow", () => {
  it("keeps a size within its limits", () => {
    expect(fitWindow({ width: 100, height: 300 }, room, min)).toEqual({ width: 240, height: 300 });
    expect(fitWindow({ width: 900, height: 900 }, room, min, { width: 400 })).toEqual({
      width: 400,
      height: 600,
    });
  });

  it("makes it smaller than its smallest where the room is", () => {
    expect(fitWindow(size, { width: 200, height: 100 }, min)).toEqual({ width: 200, height: 100 });
  });

  it("doesn't let a largest below the smallest win", () => {
    expect(fitWindow(size, room, min, { width: 50 }).width).toBe(240);
  });
});

describe("keepInside", () => {
  it("brings it back from beyond each edge", () => {
    expect(keepInside({ x: -50, y: -9 }, size, room)).toEqual({ x: 0, y: 0 });
    expect(keepInside({ x: 5000, y: 5000 }, { width: 300, height: 44 }, room)).toEqual({
      x: 500,
      y: 556,
    });
    expect(keepInside({ x: 12.4, y: 7.6 }, size, room)).toEqual({ x: 12, y: 8 });
  });

  it("stands at the upper left where it is larger than the room", () => {
    expect(keepInside({ x: 10, y: 10 }, size, { width: 100, height: 100 })).toEqual({
      x: 0,
      y: 0,
    });
  });
});

describe("cascadePlace", () => {
  it("goes down in steps, and begins again beside them where the room ends", () => {
    const small = { width: 300, height: 200 };
    const places = Array.from({ length: 14 }, (_, i) =>
      cascadePlace(i, small, { width: 1000, height: 700 }),
    );
    expect(places.slice(0, 2)).toEqual([
      { x: 40, y: 40 },
      { x: 80, y: 80 },
    ]);
    expect(places[11]).toEqual({ x: 480, y: 480 });
    // To the right of all heads that it would cover.
    expect(places[12]).toEqual({ x: 280, y: 40 });
    expect(places[13]).toEqual({ x: 320, y: 80 });
  });

  it("puts them beside each other where there is no room for a second step", () => {
    const low = { width: 1000, height: 384 };
    const places = [0, 1, 2].map((i) => cascadePlace(i, { width: 360, height: 320 }, low));
    expect(places).toEqual([
      { x: 40, y: 40 },
      { x: 120, y: 40 },
      { x: 200, y: 40 },
    ]);
  });
});

describe("placeInCorner", () => {
  it.each<[WindowCorner, number, number]>([
    ["center", 250, 200],
    ["top-left", 16, 16],
    ["top-right", 484, 16],
    ["bottom-left", 16, 384],
    ["bottom-right", 484, 384],
  ])("%s", (corner, x, y) => {
    expect(placeInCorner(corner, size, room)).toEqual({ x, y });
  });
});
