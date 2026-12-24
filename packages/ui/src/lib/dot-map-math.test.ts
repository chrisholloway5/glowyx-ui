import { describe, expect, it } from "vitest";
import { mapArcs, spreadPlaces } from "./dot-map-math.js";
import { projection } from "./geo-projection.js";

const view = projection().fit("world", { width: 1000 });
const tokyo = { longitude: 139.7, latitude: 35.7 };
const vancouver = { longitude: -123.1, latitude: 49.3 };
const berlin = { longitude: 13.4, latitude: 52.5 };
const lagos = { longitude: 3.4, latitude: 6.5 };

const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);
/** Points along a curve "M x y Q cx cy x y". */
function along(d: string) {
  const [ax = 0, ay = 0, cx = 0, cy = 0, bx = 0, by = 0] = numbers(d);
  return Array.from({ length: 21 }, (_, i) => {
    const t = i / 20;
    const mix = (a: number, c: number, b: number) =>
      (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b;
    return { x: mix(ax, cx, bx), y: mix(ay, cy, by) };
  });
}

describe("spreadPlaces", () => {
  it("leaves places alone that are far from each other", () => {
    const [point] = spreadPlaces([berlin, tokyo], view, 20);
    const there = view.project(berlin);
    expect(point?.x).toBeCloseTo(there?.x ?? 0, 1);
    expect(point?.y).toBeCloseTo(there?.y ?? 0, 1);
  });

  it("moves close ones apart, also those in one place, and always the same way", () => {
    const places = [berlin, berlin, { longitude: 13.8, latitude: 52.3 }, berlin];
    const points = spreadPlaces(places, view, 20);
    for (const [i, a] of points.entries()) {
      for (const b of points.slice(i + 1)) {
        expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.y ?? 0) - (b?.y ?? 0))).toBeGreaterThan(
          17,
        );
      }
    }
    expect(spreadPlaces(places, view, 20)).toEqual(points);
  });

  it("has no point for a place outside of the area or of the world", () => {
    const europe = projection().fit([-12, 35, 32, 71], { width: 1000 });
    expect(spreadPlaces([tokyo, { longitude: Number.NaN, latitude: 0 }], europe, 20)).toEqual([
      null,
      null,
    ]);
  });
});

describe("mapArcs", () => {
  it("bends above the straight line, whichever way it goes", () => {
    for (const [from, to] of [
      [vancouver, berlin],
      [berlin, vancouver],
    ] as const) {
      const [arc, ...others] = mapArcs(view, from, to);
      expect(others).toEqual([]);
      const [ax = 0, ay = 0, , , bx = 0, by = 0] = numbers(arc?.d ?? "");
      for (const { x, y } of along(arc?.d ?? "").slice(1, -1)) {
        expect(y).toBeLessThan(ay + ((by - ay) * (x - ax)) / (bx - ax));
        expect(y).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("goes over the edge in two curves that meet there, and never across the map", () => {
    const [out, back, ...others] = mapArcs(view, tokyo, vancouver);
    expect(others).toEqual([]);
    const [leaves, enters] = [along(out?.d ?? "").at(-1), along(back?.d ?? "")[0]];
    expect(leaves?.y).toBeCloseTo(enters?.y ?? 0, 1);
    for (const { x } of along(out?.d ?? "")) expect(x).toBeGreaterThan(view.width * 0.75);
    for (const { x } of along(back?.d ?? "")) expect(x).toBeLessThan(view.width * 0.35);
    for (const { x, y } of [...along(out?.d ?? ""), ...along(back?.d ?? "")]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(view.width);
      expect(y).toBeGreaterThanOrEqual(0);
    }
  });

  it("rounds the ends, which another browser works out a hair differently from the server", () => {
    for (const { from, to } of mapArcs(view, tokyo, vancouver)) {
      for (const n of [from.x, from.y, to.x, to.y]) expect(n).toBe(Math.round(n * 100) / 100);
    }
  });

  it("bends one that goes straight down to where there is room", () => {
    const [arc] = mapArcs(view, berlin, lagos);
    const middle = along(arc?.d ?? "")[10];
    expect(middle?.x).toBeLessThan(view.width);
    expect(arc?.d).not.toContain("NaN");
  });

  it("begins and ends where the points were moved to", () => {
    const [arc] = mapArcs(view, berlin, vancouver, {
      from: { x: 1, y: 100 },
      to: { x: 300, y: 90 },
    });
    expect(arc?.d).toMatch(/^M1 100Q.* 300 90$/);
  });

  it("has nothing between a place and itself, or one that can't be", () => {
    expect(mapArcs(view, berlin, berlin)).toEqual([]);
    expect(mapArcs(view, berlin, { longitude: 0, latitude: 100 })).toEqual([]);
  });
});
