import { describe, expect, it, vi } from "vitest";
import {
  frameOf,
  joinPins,
  type LocatorMapDrawing,
  type LocatorMapFrame,
  placeNames,
} from "./locator-map-places.js";
import { projectPoint, worldOutline } from "./world-outline.js";

const at = (latitude: number, longitude: number) => ({ latitude, longitude });
const lisbon = at(38.72, -9.14);
const vienna = at(48.21, 16.37);
const fit = { view: "fit" } as const;
const all = { view: "all" } as const;
const pointOf = (frame: LocatorMapFrame, index: number) => {
  const point = frame.points[index];
  if (!point) throw new Error(`place ${index} is not on the map`);
  return point;
};

describe("the world", () => {
  it("has known cities in the right place", () => {
    const frame = frameOf("world", [lisbon, at(-33.87, 151.21), at(40.71, -74.01)], all);
    const [, , width, height] = frame.viewBox;
    const own = projectPoint(lisbon);
    expect(pointOf(frame, 0).x).toBeCloseTo((own?.x ?? 0) / worldOutline.viewBox[2], 3);
    expect(pointOf(frame, 0).y).toBeCloseTo((own?.y ?? 0) / worldOutline.viewBox[3], 2);
    expect(width / height).toBeCloseTo(1000 / 433, 1);
    const [first, sydney, newYork] = [0, 1, 2].map((index) => pointOf(frame, index));
    expect(sydney?.x).toBeGreaterThan(0.8);
    expect(sydney?.y).toBeGreaterThan(0.6);
    expect(newYork?.x).toBeLessThan(first?.x ?? 0);
    expect(frame.path.startsWith("M")).toBe(true);
  });

  it("closes in on the places, with room round them", () => {
    const { points, viewBox } = frameOf("world", [lisbon, vienna], fit);
    expect(viewBox[2] / viewBox[3]).toBeCloseTo(1.6);
    for (const point of points) {
      expect(point?.x).toBeGreaterThanOrEqual(0.099);
      expect(point?.x).toBeLessThanOrEqual(0.901);
      expect(point?.y).toBeGreaterThan(0.1);
      expect(point?.y).toBeLessThan(0.9);
    }
    expect((points[0]?.x ?? 0) + (points[1]?.x ?? 0)).toBeCloseTo(1);
    expect(points[1]?.y).toBeLessThan(points[0]?.y ?? 0);
  });

  it("has a single place in the middle, and not too close", () => {
    const { points, maxZoom } = frameOf("world", [vienna], fit);
    expect(points[0]?.x).toBeCloseTo(0.5);
    expect(points[0]?.y).toBeCloseTo(0.5, 1);
    // From some 17 degrees to 6.
    expect(maxZoom).toBeGreaterThan(2.6);
    expect(maxZoom).toBeLessThan(3.1);
  });

  it("frames places on both sides of the 180th meridian the short way round", () => {
    const suva = at(-18.14, 178.44);
    const apia = at(-13.83, -171.76);
    const { points, maxZoom } = frameOf("world", [suva, apia], fit);
    expect(points[0]?.x).toBeLessThan(points[1]?.x ?? 0);
    // 10 degrees apart, and not 350.
    expect(maxZoom).toBeLessThan(4);
  });

  it("shows places all over the world on a map that keeps sizes true", () => {
    const { points } = frameOf("world", [lisbon, at(-33.87, 151.21), at(40.71, -74.01)], fit);
    expect(points.every(Boolean)).toBe(true);
  });

  it("leaves out what can't be, and is whole without any place", () => {
    const { points } = frameOf("world", [at(151.2, -33.9), at(Number.NaN, 4), vienna], fit);
    expect(points[0]).toBeNull();
    expect(points[1]).toBeNull();
    expect(points[2]?.x).toBeCloseTo(0.5);
    expect(frameOf("world", [], fit).path).not.toBe("");
  });
});

describe("a map of your own", () => {
  const town: LocatorMapDrawing = {
    path: "M0 0H600V400H0Z",
    viewBox: [0, 0, 600, 400],
    bounds: [13, 47.79, 13.08, 47.823],
  };

  it("puts places between its edges", () => {
    const places = [at(47.823, 13), at(47.79, 13.08), at(47.8065, 13.04)];
    const { points, viewBox, path } = frameOf(town, places, all);
    expect(viewBox).toEqual([0, 0, 600, 400]);
    expect(path).toBe(town.path);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points[1]?.x).toBeCloseTo(1);
    expect(points[1]?.y).toBeCloseTo(1);
    expect(points[2]?.x).toBeCloseTo(0.5);
    expect(points[2]?.y).toBeCloseTo(0.5, 2);
  });

  it("leaves out what lies beyond them", () => {
    const { points } = frameOf(town, [at(47.8, 13.2), at(47.8, 12.99), at(47.9, 13.04)], all);
    expect(points).toEqual([null, null, null]);
  });

  it("closes in without leaving the map, and never to less than a third of it", () => {
    const { points, viewBox } = frameOf(town, [at(47.821, 13.002), at(47.9, 14)], fit);
    expect(viewBox.map(Math.round)).toEqual([0, 0, 200, 133]);
    expect(points[0]?.x).toBeCloseTo((0.002 / 0.08) * 3);
    expect(points[1]).toBeNull();
  });

  it("asks the drawing where a place is, and turns over the date line", () => {
    const project = ({ latitude, longitude }: { latitude: number; longitude: number }) =>
      longitude > 100 ? null : { x: 10 + longitude, y: 20 + latitude };
    const plan = { path: "M0 0", viewBox: [10, 20, 100, 50], project } as const;
    const { points } = frameOf(plan, [at(25, 50), at(0, 120)], all);
    expect(points).toEqual([{ x: 0.5, y: 0.5 }, null]);

    const picture = {
      src: "/fiji.webp",
      width: 400,
      height: 400,
      bounds: [170, -20, -170, 0],
    } as const;
    const over = frameOf(picture, [at(-10, 175), at(-10, -175), at(-10, 160)], all).points;
    expect(over.map((point) => point?.x)).toEqual([0.25, 0.75, undefined]);
  });

  it("stands in the middle of a frame of another shape", () => {
    const { points, viewBox } = frameOf(town, [at(47.823, 13)], { view: "all", ratio: 3 });
    expect(viewBox).toEqual([-300, 0, 1200, 400]);
    expect(points[0]?.x).toBeCloseTo(0.25);
  });
});

describe("pins that lie on each other", () => {
  const size = { width: 100, height: 100 };

  it("stand as one in their middle, in the order of the first", () => {
    const points = [
      { x: 0.9, y: 0.9 },
      null,
      { x: 0.1, y: 0.1 },
      { x: 0.2, y: 0.1 },
      { x: 0.92, y: 0.9 },
    ];
    expect(joinPins(points, size, 20)).toEqual([
      { x: 0.91, y: 0.9, members: [0, 4] },
      { x: expect.closeTo(0.15), y: 0.1, members: [2, 3] },
    ]);
    expect(joinPins(points, { width: 2000, height: 2000 }, 20)).toHaveLength(4);
  });

  it("leaves no two too close, and loses none", () => {
    const points = Array.from({ length: 60 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 61) % 100 }))
      // On a map a hundred px large.
      .map(({ x, y }) => ({ x: x / 100, y: y / 100 }));
    const groups = joinPins(points, size, 24);
    for (const [i, a] of groups.entries()) {
      for (const b of groups.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y) * 100).toBeGreaterThanOrEqual(24);
      }
    }
    const members = groups.flatMap((group) => group.members).sort((a, b) => a - b);
    expect(members).toEqual(points.map((_, index) => index));
  });

  it("measures few enough distances for the shops of a whole country, at each step of a zoom", () => {
    const measure = vi.spyOn(Math, "hypot");
    const points = Array.from({ length: 300 }, (_, i) => ({
      x: ((i * 7919) % 1009) / 1009,
      y: ((i * 104729) % 997) / 997,
    }));
    const groups = joinPins(points, { width: 640, height: 400 }, 28);
    expect(groups.length).toBeLessThan(150);
    expect(measure.mock.calls.length).toBeLessThan(300 * 300 * 2);
    measure.mockRestore();
  });
});

describe("names", () => {
  const size = { width: 400, height: 200 };
  const pin = (x: number, y: number, name = 60) => ({ x: x / 400, y: y / 200, name });

  it("stand to the right, else to the left, else nowhere", () => {
    expect(placeNames([pin(100, 100)], size)).toEqual(["right"]);
    expect(placeNames([pin(380, 100)], size)).toEqual(["left"]);
    // The second pin is in the way of the first name, whose left is free.
    expect(placeNames([pin(100, 100), pin(150, 100)], size)).toEqual(["left", "right"]);
    expect(placeNames([pin(40, 100), pin(80, 100)], size)).toEqual(["none", "right"]);
    expect(placeNames([pin(100, 100), pin(150, 130)], size)).toEqual(["right", "right"]);
  });

  it("know that a tall pin stands above its place", () => {
    const tall = { ...pin(150, 125, 0), isTall: true };
    expect(placeNames([pin(100, 100), tall], size)).toEqual(["left", "none"]);
    expect(placeNames([pin(100, 100), { ...tall, isTall: false }], size)).toEqual([
      "right",
      "none",
    ]);
  });
});
