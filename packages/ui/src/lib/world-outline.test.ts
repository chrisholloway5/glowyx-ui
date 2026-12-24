import { describe, expect, it } from "vitest";
import type { Point } from "./chart-utils.js";
import { type GeoPlace, type GeoView, projection } from "./geo-projection.js";
import { outlinePath, projectPoint, worldOutline } from "./world-outline.js";

/** The corners of each ring, read as a browser reads the path. */
function ringsOf(path: string): Point[][] {
  return [...path.matchAll(/M([^l]+)l([^Z]+)Z/g)].map(([, start, steps]) => {
    const [x = 0, y = 0] = (start as string).split(" ").map(Number);
    const ring = [{ x, y }];
    const numbers = ((steps as string).match(/-?(\d+(\.\d+)?|\.\d+)/g) ?? []).map(Number);
    let at = { x, y };
    for (let i = 0; i < numbers.length; i += 2) {
      at = { x: at.x + (numbers[i] as number), y: at.y + (numbers[i + 1] as number) };
      ring.push(at);
    }
    return ring;
  });
}

/** How often the rings wind around a point, and how often a ray from it crosses them. */
function around(rings: readonly Point[][], { x, y }: Point) {
  let winding = 0;
  let crossings = 0;
  for (const ring of rings) {
    let a = ring[ring.length - 1] as Point;
    for (const b of ring) {
      if (a.y > y !== b.y > y && a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y) > x) {
        winding += b.y > a.y ? 1 : -1;
        crossings++;
      }
      a = b;
    }
  }
  return { winding, crossings };
}

/** Whether both fill rules paint the point, or neither does. */
function isLand(rings: readonly Point[][], point: Point | null): boolean {
  if (!point) throw new Error("nowhere");
  const { winding, crossings } = around(rings, point);
  expect(winding !== 0, "nonzero and evenodd agree").toBe(crossings % 2 === 1);
  return winding !== 0;
}

const world = ringsOf(worldOutline.path);

// Inland, or on an island large enough to hold them: the coast is only right to some 20 km.
const lands: Record<string, GeoPlace> = {
  Madrid: { longitude: -3.7, latitude: 40.42 },
  Berlin: { longitude: 13.4, latitude: 52.52 },
  Birmingham: { longitude: -1.9, latitude: 52.48 },
  Nairobi: { longitude: 36.82, latitude: -1.29 },
  Johannesburg: { longitude: 28.05, latitude: -26.2 },
  Antananarivo: { longitude: 47.52, latitude: -18.88 },
  Delhi: { longitude: 77.21, latitude: 28.61 },
  Beijing: { longitude: 116.4, latitude: 39.9 },
  Kyoto: { longitude: 135.77, latitude: 35.01 },
  "Alice Springs": { longitude: 133.88, latitude: -23.7 },
  Hamilton: { longitude: 175.28, latitude: -37.79 },
  Denver: { longitude: -104.99, latitude: 39.74 },
  "Mexico City": { longitude: -99.13, latitude: 19.43 },
  Brasilia: { longitude: -47.88, latitude: -15.79 },
  Chukotka: { longitude: 179, latitude: 67.5 },
  "Chukotka past the date line": { longitude: -178, latitude: 67 },
  Singapore: { longitude: 103.82, latitude: 1.36 },
  Mauritius: { longitude: 57.55, latitude: -20.3 },
  Oahu: { longitude: -158.0, latitude: 21.48 },
};
const seas: Record<string, GeoPlace> = {
  Atlantic: { longitude: -35, latitude: 30 },
  Pacific: { longitude: -140, latitude: 5 },
  Mediterranean: { longitude: 18.5, latitude: 34.5 },
  "Hudson Bay": { longitude: -86, latitude: 59 },
  "Red Sea": { longitude: 38, latitude: 20.5 },
  "Caspian Sea": { longitude: 51, latitude: 40 },
  "Bering Sea": { longitude: 180, latitude: 58 },
  "Southern Ocean": { longitude: 0, latitude: -55 },
};

describe("worldOutline", () => {
  it.each(Object.entries(lands))("has land at %s", (_, place) => {
    expect(isLand(world, projectPoint(place))).toBe(true);
  });

  it.each(Object.entries(seas))("has none in the %s", (_, place) => {
    expect(isLand(world, projectPoint(place))).toBe(false);
  });

  it("is a short path of plain numbers inside its box", () => {
    expect(worldOutline.projection).toBe("equal-earth");
    expect(worldOutline.path).toMatch(/^(M\d+(\.\d)? \d+(\.\d)?l[-\d. ]+Z)+$/);
    expect(worldOutline.path.length).toBeLessThan(65_000);
    const [left, top, width, height] = worldOutline.viewBox;
    const points = world.flat();
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(left);
    expect(Math.max(...xs)).toBeLessThanOrEqual(left + width);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(top);
    expect(Math.max(...ys)).toBeLessThanOrEqual(top + height);
    // And it fills the box: only the empty Pacific and Arctic are left at its edges.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(width * 0.85);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(height * 0.97);
  });
});

describe("projectPoint", () => {
  it("puts 0° in the middle, east to the right and north up", () => {
    const middle = projectPoint({ longitude: 0, latitude: 0 }) as Point;
    expect(middle.x).toBeCloseTo(500, 6);
    const east = projectPoint({ longitude: 180, latitude: 0 }) as Point;
    expect(east.x).toBeCloseTo(1000, 6);
    expect(east.y).toBeCloseTo(middle.y, 6);
    expect((projectPoint({ longitude: 0, latitude: 40 }) as Point).y).toBeLessThan(middle.y);
  });

  it("goes on at the other side past 180°", () => {
    const at = (longitude: number) => projectPoint({ longitude, latitude: 10 }) as Point;
    expect(at(181).x).toBeCloseTo(at(-179).x, 9);
    expect(at(-190).x).toBeCloseTo(at(170).x, 9);
  });

  it("holds a latitude within 90° and has no place for what isn't a number", () => {
    expect(projectPoint({ longitude: 20, latitude: 95 })).toEqual(
      projectPoint({ longitude: 20, latitude: 90 }),
    );
    expect(projectPoint({ longitude: 20, latitude: Number.NaN })).toBeNull();
    expect(projectPoint({ longitude: Number.POSITIVE_INFINITY, latitude: 0 })).toBeNull();
  });
});

describe("outlinePath", () => {
  const landAt = (view: GeoView, names: readonly string[], path = outlinePath(view)) =>
    names.filter((name) => isLand(ringsOf(path), view.project(lands[name] as GeoPlace)));

  it("draws the same land on every projection", () => {
    const names = ["Madrid", "Nairobi", "Kyoto", "Denver", "Chukotka"];
    for (const name of ["equal-earth", "mercator", "equirectangular"] as const) {
      const view = projection(name).fit("world", { width: 800 });
      expect(outlinePath(view), name).not.toMatch(/NaN|Infinity|e-/);
      expect(landAt(view, names), name).toEqual(names);
    }
    const europe = projection("conic").fit([-12, 35, 40, 70], { width: 600 });
    expect(landAt(europe, ["Madrid", "Berlin", "Birmingham"])).toHaveLength(3);
  });

  it("has no cut at the date line on a map around it", () => {
    const view = projection().fit([160, 50, -160, 75], { width: 600 });
    expect(view.center).toBeCloseTo(180, 6);
    const path = outlinePath(view);
    expect(landAt(view, ["Chukotka", "Chukotka past the date line"], path)).toHaveLength(2);
    const middle = view.project({ longitude: 180, latitude: 67 }) as Point;
    // No edge runs down the line itself.
    const down = ringsOf(path).flatMap((ring) =>
      ring.filter((b, i) => {
        const a = ring[i - 1];
        return a && Math.abs(a.x - middle.x) < 1 && Math.abs(b.x - middle.x) < 1
          ? Math.abs(a.y - b.y) > 20
          : false;
      }),
    );
    expect(down).toEqual([]);
  });

  it("is finer on a map of a part, or when asked to be", () => {
    const view = projection().fit("world", { width: 1000 });
    expect(outlinePath(view, 0.3 / 8).length).toBeGreaterThan(outlinePath(view).length * 1.1);
    const malta = projection().fit([11.9, 33.4, 16.9, 38.4], { width: 600 });
    expect(
      isLand(ringsOf(outlinePath(malta)), malta.project({ longitude: 14.4, latitude: 35.9 })),
    ).toBe(true);
  });

  it("has no island that rounding has pressed into a line", () => {
    // Degrees as they are, so that a tenth of one is a unit here.
    const view = projection("equirectangular").fit("world", { width: 3600 });
    const flat = ringsOf(outlinePath(view, 0.01)).filter((ring) => {
      let a = ring[ring.length - 1] as Point;
      let area = 0;
      for (const b of ring) {
        area += (a.x - b.x) * (a.y + b.y);
        a = b;
      }
      return Math.abs(area) < 0.5;
    });
    expect(flat.map(([first]) => first && view.invert(first))).toEqual([]);
  });

  it("has no land on a plane", () => {
    expect(outlinePath(projection("plane").fit([0, 0, 10, 10], { width: 100 }))).toBe("");
  });
});
