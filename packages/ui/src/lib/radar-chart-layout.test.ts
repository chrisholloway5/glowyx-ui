import { describe, expect, it } from "vitest";
import { radarPaths, radarScale } from "./radar-chart-layout.js";

const options = {
  min: 0,
  max: undefined,
  rings: 4,
  maxima: undefined,
  locale: "en-US",
  format: undefined,
};
const numbers = (path: string) => (path.match(/-?[\d.]+/g) ?? []).map(Number);

/** Points along a path of M and C commands, as distances from the middle. */
function radiiAlong(path: string): number[] {
  const [mx, my, ...rest] = numbers(path);
  let [x, y] = [mx as number, my as number];
  const found: number[] = [];
  for (let i = 0; i + 5 < rest.length; i += 6) {
    const [ax, ay, bx, by, cx, cy] = rest.slice(i, i + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    for (let t = 0; t <= 1; t += 0.1) {
      const u = 1 - t;
      const mix = (a: number, b: number, c: number, d: number) =>
        u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
      found.push(Math.hypot(mix(x, ax, bx, cx), mix(y, ay, by, cy)));
    }
    [x, y] = [cx, cy];
  }
  return found;
}

describe("radarScale", () => {
  it("runs from zero to a round number, with a ring for each step", () => {
    const { shareOf, rings } = radarScale([72, 88, null], options);
    expect(rings.map(({ text }) => text)).toEqual(["25", "50", "75", "100"]);
    expect(shareOf(75, 0)).toBeCloseTo(0.75);
  });

  it("keeps the ends as given, and draws the rim where no round number is", () => {
    const { shareOf, rings } = radarScale([3], { ...options, min: 1, max: 4.75 });
    expect(shareOf(1, 0)).toBe(0);
    expect(shareOf(4.75, 0)).toBe(1);
    expect(shareOf(9.5, 0)).toBeGreaterThan(1);
    expect(rings[rings.length - 1]).toEqual({ fraction: 1, text: "4.75" });
  });

  it("gives each spoke its own scale, and none to a spoke without a maximum", () => {
    const { shareOf, rings } = radarScale([90, 3], { ...options, maxima: [180, 12, null, 0] });
    expect(shareOf(90, 0)).toBe(0.5);
    expect(shareOf(3, 1)).toBe(0.25);
    expect(shareOf(3, 2)).toBeNull();
    expect(shareOf(3, 3)).toBeNull();
    expect(rings.map(({ text }) => text)).toEqual(["25%", "50%", "75%", "100%"]);
  });

  it("has a scale for nothing but zeros", () => {
    const { shareOf, rings } = radarScale([0, 0, 0], options);
    expect(shareOf(0, 0)).toBe(0);
    expect(rings[rings.length - 1]?.fraction).toBe(1);
  });
});

describe("radarPaths", () => {
  it("closes an outline that has every value", () => {
    const { line, area } = radarPaths([100, 50, 100, 50], "linear");
    expect(line).toBe("M0 -100L50 0L0 100L-50 0L0 -100Z");
    expect(area).toBe(line);
  });

  it("breaks at a missing value, also over the top", () => {
    const { line, area } = radarPaths([10, 20, null, 40], "linear");
    // From the last spoke over the first to the second, and never through the middle.
    expect(line).toBe("M-40 0L0 -10L20 0");
    expect(area).toBe(`${line}L0 0Z`);
  });

  it("has no line for a value between two gaps", () => {
    expect(radarPaths([10, null, 30, null, 50, null], "linear")).toEqual({ line: "", area: "" });
    expect(radarPaths([null, null, null], "smooth")).toEqual({ line: "", area: "" });
  });

  it("joins equal values by the circle they lie on", () => {
    for (const spokes of [3, 5, 8]) {
      const { line } = radarPaths(Array(spokes).fill(60), "smooth");
      for (const radius of radiiAlong(line)) expect(Math.abs(radius - 60)).toBeLessThan(0.1);
    }
  });

  it("never bends past the largest value or behind the middle", () => {
    const { line } = radarPaths([100, 0, 100, 40, 100, 0], "smooth");
    for (const radius of radiiAlong(line)) expect(radius).toBeLessThan(101.5);
    expect(line).not.toContain("NaN");
  });
});
