import { describe, expect, it } from "vitest";
import { evenPoints, greatArc, type Point3, rotatePoint, toPoint } from "./sphere.js";

const near = (x: number, y: number, z: number) => ({
  x: expect.closeTo(x, 4),
  y: expect.closeTo(y, 4),
  z: expect.closeTo(z, 4),
});
const size = ({ x, y, z }: Point3) => Math.hypot(x, y, z);
const middle = (points: readonly Point3[]) => points[(points.length - 1) / 2] as Point3;

describe("toPoint", () => {
  // Worked out by hand from cos(lat)·sin(lng), -sin(lat), cos(lat)·cos(lng).
  it.each([
    ["the front", 0, 0, [0, 0, 1]],
    ["the North Pole", 90, 40, [0, -1, 0]],
    ["London", 51.5, -0.13, [-0.0014, -0.7826, 0.6225]],
    ["Quito", -0.18, -78.47, [-0.9798, 0.0031, 0.1999]],
    ["Sydney", -33.87, 151.21, [0.3999, 0.5573, -0.7277]],
  ] as const)("puts %s in its place", (_, latitude, longitude, [x, y, z]) => {
    expect(toPoint(latitude, longitude)).toEqual(near(x, y, z));
  });

  it("goes round with a longitude, and stops at the poles with a latitude", () => {
    const { x, y, z } = toPoint(10, -170);
    expect(toPoint(10, 190)).toEqual(near(x, y, z));
    expect(toPoint(120, 0)).toEqual(near(0, -1, 0));
    expect(toPoint(-120, 0)).toEqual(near(0, 1, 0));
  });
});

describe("rotatePoint", () => {
  it("turns to the right, and tips the top to the reader", () => {
    expect(rotatePoint(toPoint(0, 0), { turn: 90 })).toEqual(near(1, 0, 0));
    expect(rotatePoint(toPoint(90, 0), { tip: 90 })).toEqual(near(0, 0, 1));
    expect(rotatePoint(toPoint(20, 30))).toEqual(toPoint(20, 30));
  });

  it("brings any place to the middle", () => {
    const sydney = rotatePoint(toPoint(-33.87, 151.21), { turn: -151.21, tip: -33.87 });
    expect(sydney).toEqual(near(0, 0, 1));
  });
});

describe("evenPoints", () => {
  it("gives none for 0, and the front for 1", () => {
    expect([evenPoints(0), evenPoints(-3), evenPoints(Number.NaN)]).toEqual([[], [], []]);
    expect(evenPoints(1)).toEqual([near(0, 0, 1)]);
    expect(evenPoints(3.9)).toEqual(evenPoints(3));
  });

  it("spreads 500 over the whole ball, none of them close to another", () => {
    const points = evenPoints(500);
    expect(points).toHaveLength(500);
    expect(points.every((point) => Math.abs(size(point) - 1) < 1e-9)).toBe(true);
    const sum = (axis: keyof Point3) => points.reduce((all, point) => all + point[axis], 0) / 500;
    for (const axis of ["x", "y", "z"] as const) expect(Math.abs(sum(axis))).toBeLessThan(0.01);
    // 500 even caps would have their middles about 0.16 apart.
    let closest = Number.POSITIVE_INFINITY;
    for (const [i, a] of points.entries()) {
      for (const b of points.slice(i + 1)) {
        closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
      }
    }
    expect(closest).toBeGreaterThan(0.12);
  });
});

describe("greatArc", () => {
  it("begins and ends on the ball, and stands off it in the middle", () => {
    const [from, to] = [toPoint(51.5, -0.13), toPoint(-0.18, -78.47)];
    const arc = greatArc(from, to, { lift: 0.3, steps: 10 });
    expect(arc).toHaveLength(11);
    expect(arc[0]).toEqual(near(from.x, from.y, from.z));
    expect(arc.at(-1)).toEqual(near(to.x, to.y, to.z));
    expect(size(middle(arc))).toBeCloseTo(1.3);
    expect(greatArc(from, to)).toHaveLength(33);
  });

  it("takes the short way over the date line", () => {
    const arc = greatArc(toPoint(0, 170), toPoint(0, -170), { lift: 0 });
    expect(middle(arc)).toEqual(near(0, 0, -1));
  });

  it.each([
    ["on the equator", toPoint(0, 0), toPoint(0, 180), near(0, -1, 0)],
    ["elsewhere", toPoint(40, 20), toPoint(-40, -160), undefined],
    ["from pole to pole", toPoint(90, 0), toPoint(-90, 0), near(0, 0, 1)],
  ])("goes over the north between opposite places %s", (_, from, to, over) => {
    const arc = greatArc(from, to, { lift: 0 });
    expect(arc.every((point) => Math.abs(size(point) - 1) < 1e-6)).toBe(true);
    expect(arc.at(-1)).toEqual(near(to.x, to.y, to.z));
    if (over) expect(middle(arc)).toEqual(over);
    // Up from 40 north, over the pole and down the other side.
    else expect(Math.min(...arc.map(({ y }) => y))).toBeLessThan(-0.99);
  });

  it("gives one point for the same place twice", () => {
    const here = toPoint(35.7, 139.7);
    expect(greatArc(here, toPoint(35.7, 139.7))).toEqual([here]);
  });

  it("draws one line at least, whatever the steps", () => {
    const ends = [toPoint(0, 0), toPoint(0, 90)] as const;
    expect(greatArc(...ends, { steps: 0 })).toHaveLength(2);
    expect(greatArc(...ends, { steps: Number.NaN })).toHaveLength(2);
  });
});
