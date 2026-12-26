import { describe, expect, it } from "vitest";
import { type GeoPlace, type GeoView, projection } from "./geo-projection.js";
import { dotsPath, type LandDotsPath, worldDots } from "./land-dots.js";

const world = projection().fit("world", { width: 1000 });

/** The middle of each dot of a path of circles or squares. */
function dotsOf(path: LandDotsPath) {
  const gap = Number(path.strokeDasharray?.split(" ")[1]);
  return [...path.d.matchAll(/M(\S+) ([^h]+)h([^M]+)/g)].flatMap(([, x, y, long]) =>
    Array.from({ length: Math.floor(Number(long) / gap) + 1 }, (_, i) => ({
      x: Number(x) + i * gap,
      y: Number(y),
    })),
  );
}

/** How far the nearest dot is from a place, in gaps. */
function away(view: GeoView, place: GeoPlace, density: "coarse" | "fine" = "fine"): number {
  const { land, gap } = dotsPath(view, { density });
  const at = view.project(place);
  if (!at) throw new Error("nowhere");
  return Math.min(...dotsOf(land).map((dot) => Math.hypot(dot.x - at.x, dot.y - at.y) / gap));
}

const cities: Record<string, GeoPlace> = {
  Lisbon: { longitude: -9.14, latitude: 38.72 },
  Reykjavik: { longitude: -21.94, latitude: 64.15 },
  Nairobi: { longitude: 36.82, latitude: -1.29 },
  "Cape Town": { longitude: 18.42, latitude: -33.93 },
  Lima: { longitude: -77.04, latitude: -12.05 },
  "New York": { longitude: -74.0, latitude: 40.71 },
  Anchorage: { longitude: -149.9, latitude: 61.22 },
  Ushuaia: { longitude: -68.3, latitude: -54.8 },
  Mumbai: { longitude: 72.88, latitude: 19.08 },
  Singapore: { longitude: 103.82, latitude: 1.35 },
  Osaka: { longitude: 135.5, latitude: 34.69 },
  Perth: { longitude: 115.86, latitude: -31.95 },
  Auckland: { longitude: 174.76, latitude: -36.85 },
};
const seas: Record<string, GeoPlace> = {
  Atlantic: { longitude: -35, latitude: 30 },
  "South Atlantic": { longitude: -15, latitude: -30 },
  Pacific: { longitude: -140, latitude: 5 },
  Indian: { longitude: 80, latitude: -25 },
  Mediterranean: { longitude: 18.5, latitude: 34.5 },
  "Hudson Bay": { longitude: -86, latitude: 59 },
};

describe("dotsPath", () => {
  it.each(Object.entries(cities))("has land at %s", (_, place) => {
    expect(away(world, place)).toBeLessThan(1.5);
    expect(away(world, place, "coarse")).toBeLessThan(1.5);
  });

  it.each(Object.entries(seas))("has none in the middle of the %s", (_, place) => {
    expect(away(world, place)).toBeGreaterThan(1);
  });

  it("draws some 1,900 or 6,500 dots as one short path", () => {
    const coarse = dotsPath(world);
    const fine = dotsPath(world, { density: "fine" });
    expect(coarse.count).toBeGreaterThan(1800);
    expect(coarse.count).toBeLessThan(2100);
    expect(fine.count).toBeGreaterThan(6300);
    expect(fine.count).toBeLessThan(6800);
    expect(dotsOf(coarse.land)).toHaveLength(coarse.count);
    expect(dotsOf(fine.land)).toHaveLength(fine.count);
    expect(coarse.land.d.length).toBeLessThan(6500);
    expect(fine.land.d.length).toBeLessThan(14_000);
    expect(worldDots.bits.length).toBeLessThan(4200);
  });

  it("draws circles, squares in columns, and hexagons", () => {
    expect(dotsPath(world).land).toMatchObject({ fill: "none", strokeLinecap: "round" });
    const squares = dotsPath(world, { dot: "square" });
    expect(squares.land).toMatchObject({ fill: "none", strokeLinecap: "square" });
    const columns = new Set(
      dotsOf(squares.land).map(({ x }) => Math.round((((x - 500) / squares.gap) % 1) * 50) % 50),
    );
    expect(columns).toEqual(new Set([columns.values().next().value]));
    const hexagons = dotsPath(world, { dot: "hexagon" });
    expect(hexagons.land.fill).toBe("currentColor");
    expect(hexagons.land).not.toHaveProperty("stroke");
    expect(hexagons.land.d.match(/z/g)).toHaveLength(hexagons.count);
    expect(hexagons.land.d.length).toBeLessThan(110_000);
  });

  it("scales with the map", () => {
    const large = dotsPath(projection().fit("world", { width: 2000 }));
    expect(large.count).toBe(dotsPath(world).count);
    expect(large.gap).toBeCloseTo(dotsPath(world).gap * 2, 6);
  });

  it("draws every dot of a small map too", () => {
    for (const width of [45, 60, 77, 90, 130, 210]) {
      const { land, count, gap } = dotsPath(projection().fit("world", { width }), {
        density: "fine",
      });
      const dots = dotsOf(land);
      expect(dots, `${width}`).toHaveLength(count);
      // The last dot of a long row stands where the row ends, not a part of a dot before.
      const long = Math.max(...[...land.d.matchAll(/h([^M]+)/g)].map(([, h]) => Number(h)));
      const dash = Number(land.strokeDasharray?.split(" ")[1]);
      expect(Math.abs((long - gap * 0.1) / dash - Math.round(long / gap))).toBeLessThan(0.02);
    }
  });

  it("keeps every dot inside the box, on every projection", () => {
    const areas = ["world", [-20, -36, 54, 38], [110, -50, -170, 5], [-12, 35, 40, 70]] as const;
    for (const name of ["equal-earth", "mercator", "equirectangular", "conic"] as const) {
      for (const area of areas) {
        const view = projection(name).fit(area, { width: 600, height: 400 });
        const { land, count, gap } = dotsPath(view);
        const dots = dotsOf(land);
        expect(count, `${name} ${area}`).toBeGreaterThan(100);
        expect(count, `${name} ${area}`).toBeLessThan(9000);
        const out = dots.filter(
          ({ x, y }) =>
            x < gap * 0.29 || y < gap * 0.29 || x > 600 - gap * 0.29 || y > 400 - gap * 0.29,
        );
        expect(out, `${name} ${area}`).toEqual([]);
        expect(land.d).not.toMatch(/NaN|Infinity|e-/);
      }
    }
  });

  it("takes the fine dots for a part of the world", () => {
    const africa = projection().fit([-20, -36, 54, 38], { width: 600 });
    expect(dotsPath(africa)).toEqual(dotsPath(africa, { density: "fine" }));
  });

  it("draws an area that crosses the date line", () => {
    const view = projection().fit([110, -50, -170, 5], { width: 600 });
    expect(view.center).toBeCloseTo(150, 6);
    for (const name of ["Perth", "Auckland"]) {
      expect(away(view, cities[name] as GeoPlace), name).toBeLessThan(1.5);
    }
    // The same land as on the whole map, only cut and larger. Fiji lies at 178° east, the last of it past 180.
    expect(away(view, { longitude: 178, latitude: -17.8 })).toBeLessThan(1.5);
  });

  it("draws the dots near a place apart", () => {
    const spots = [
      { longitude: 135.5, latitude: 34.69, radius: 800 },
      { longitude: 179.9, latitude: 67, radius: 700 },
    ];
    const plain = dotsPath(world, { density: "fine" });
    const { land, near, count } = dotsPath(world, { density: "fine", near: spots });
    expect(count).toBe(plain.count);
    expect(dotsOf(land).length + dotsOf(near).length).toBe(count);
    const lit = dotsOf(near);
    // Chukotka, on both edges of the map.
    expect(lit.some(({ x }) => x < 250)).toBe(true);
    expect(lit.some(({ x }) => x > 750)).toBe(true);
    expect(lit.length).toBeLessThan(80);
    expect(plain.near.d).toBe("");
    expect(
      dotsPath(world, { near: [{ longitude: Number.NaN, latitude: 1, radius: 9e9 }] }).near.d,
    ).toBe("");
  });

  it("has no land on a plane, and none in the middle of an ocean", () => {
    expect(dotsPath(projection("plane").fit([0, 0, 10, 10], { width: 100 }))).toMatchObject({
      count: 0,
      land: { d: "" },
    });
    const sea = projection().fit([-150, -5, -130, 5], { width: 300 });
    expect(dotsPath(sea)).toMatchObject({ count: 0, land: { d: "" } });
  });

  it("gives the same text each time, in a moment", () => {
    // Some 7 ms for the coarse dots of the world and 22 ms for the fine ones on a desktop.
    const first = dotsPath(world, { density: "fine" }).land.d;
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      expect(dotsPath(world, { density: "fine" }).land.d === first).toBe(true);
      best = Math.min(best, performance.now() - start);
    }
    // Looking at all other dots for each one would take a second.
    expect(best).toBeLessThan(400);
  });
});
