import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { GLOBE_POINTS, type GlobePoint, globePoint, landDots } from "./globe-land.js";

const radians = Math.PI / 180;

function at(latitude: number, longitude: number): GlobePoint {
  const around = Math.cos(latitude * radians);
  return {
    x: around * Math.sin(longitude * radians),
    y: Math.sin(latitude * radians),
    z: around * Math.cos(longitude * radians),
  };
}

/** How many degrees the nearest dot of land is from a place. */
function away(latitude: number, longitude: number): number {
  const place = at(latitude, longitude);
  const nearest = Math.max(
    ...landDots().map(({ x, y, z }) => x * place.x + y * place.y + z * place.z),
  );
  return Math.acos(Math.min(1, nearest)) / radians;
}

describe("landDots", () => {
  it.each([
    ["Nairobi", -1.29, 36.82],
    ["Lima", -12.05, -77.04],
    ["Osaka", 34.69, 135.5],
    ["Reykjavik", 64.15, -21.94],
    ["Ushuaia", -54.8, -68.3],
    ["Auckland", -36.85, 174.76],
    ["the South Pole", -90, 0],
    ["Chukotka, on the date line", 67, 180],
  ])("has a dot at %s", (_, latitude, longitude) => {
    expect(away(latitude, longitude)).toBeLessThan(2);
  });

  it.each([
    ["the North Atlantic", 35, -40],
    ["the South Atlantic", -25, -15],
    ["the North Pacific", 35, -160],
    ["the South Pacific", -40, -120],
    ["the Indian Ocean", -25, 80],
    ["the Arctic Ocean", 90, 0],
    ["the Southern Ocean", -58, 90],
  ])("has none in the middle of %s", (_, latitude, longitude) => {
    expect(away(latitude, longitude)).toBeGreaterThan(5);
  });

  it("covers as much of the globe as land does", () => {
    expect(landDots().length / GLOBE_POINTS).toBeGreaterThan(0.28);
    expect(landDots().length / GLOBE_POINTS).toBeLessThan(0.31);
  });

  it("gives points of a ball of radius 1, and the same list each time", () => {
    for (const { x, y, z } of landDots()) expect(Math.hypot(x, y, z)).toBeCloseTo(1, 9);
    expect(landDots()).toBe(landDots());
  });

  it("weighs less than 4 KB", () => {
    const file = readFileSync(join(import.meta.dirname, "globe-land.ts"));
    expect(gzipSync(file).length).toBeLessThan(4000);
  });
});

describe("globePoint", () => {
  it("goes from the north pole to the south one, evenly", () => {
    expect(globePoint(0).y).toBeGreaterThan(0.999);
    expect(globePoint(GLOBE_POINTS - 1).y).toBeLessThan(-0.999);
    // The mean of evenly spread points is the middle of the ball.
    const sum = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < GLOBE_POINTS; i++) {
      const point = globePoint(i);
      sum.x += point.x;
      sum.y += point.y;
      sum.z += point.z;
    }
    expect(Math.hypot(sum.x, sum.y, sum.z) / GLOBE_POINTS).toBeLessThan(0.001);
  });
});
