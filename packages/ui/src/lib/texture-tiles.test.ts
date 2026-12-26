import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { fibreTile, fleckTile, grainSize, grainTile } from "./texture-tiles.js";

const tiles = { grainTile, fleckTile, fibreTile };

/** The grain's levels, 0 for black to 3 for white, row by row. zlib wrote the rows with filter 0. */
function levels(): number[][] {
  const png = Buffer.from(/base64,([^)]+)/.exec(grainTile)?.[1] ?? "", "base64");
  expect(png.readUInt32BE(16)).toBe(grainSize);
  expect(png.readUInt32BE(20)).toBe(grainSize);
  const at = png.indexOf("IDAT");
  const rows = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)));
  return Array.from({ length: grainSize }, (_, y) =>
    Array.from({ length: grainSize }, (_, x) => {
      const byte = rows[y * (grainSize / 4 + 1) + 1 + (x >> 2)] ?? 0;
      return (byte >> (6 - 2 * (x & 3))) & 3;
    }),
  );
}

describe.each(Object.entries(tiles))("%s", (_, tile) => {
  it("is a picture of its own of less than 2.5 KB", () => {
    expect(tile).toMatch(/^url\(data:image\/(png;base64|svg\+xml),[^()\s]+\)$/);
    expect(tile.length).toBeLessThan(2500);
  });

  it("holds nothing that React 18 escapes in a style element", () => {
    expect(tile).not.toMatch(/[&<>"']/);
  });
});

describe("the grain", () => {
  it("has as much of each of its four steps", () => {
    const count = [0, 0, 0, 0];
    for (const level of levels().flat()) count[level] = (count[level] ?? 0) + 1;
    expect(count).toEqual(new Array(4).fill(grainSize ** 2 / 4));
  });

  it("goes on over its edges as it does inside", () => {
    const px = levels();
    /** How much two columns, or two rows, that lie side by side differ, as a mean. */
    const steps = (get: (line: number, i: number) => number) =>
      px.map((_, line) => {
        const next = (line + 1) % grainSize;
        return px.reduce((sum, _, i) => sum + Math.abs(get(line, i) - get(next, i)), 0) / grainSize;
      });
    for (const all of [steps((x, y) => px[y]?.[x] ?? 0), steps((y, x) => px[y]?.[x] ?? 0)]) {
      const seam = all.pop() ?? 0;
      expect(seam).toBeGreaterThan(Math.min(...all) * 0.98);
      expect(seam).toBeLessThan(Math.max(...all) * 1.02);
    }
  });

  it("has no clumps: a square of 8 by 8 is never much darker or lighter than the whole", () => {
    const px = levels();
    const means = Array.from({ length: (grainSize / 8) ** 2 }, (_, i) => {
      const [left, top] = [(i % 8) * 8, Math.floor(i / 8) * 8];
      const square = px.slice(top, top + 8).flatMap((row) => row.slice(left, left + 8));
      return square.reduce((sum, level) => sum + level, 0) / 64;
    });
    expect(Math.min(...means)).toBeGreaterThan(1.5 * 0.8);
    expect(Math.max(...means)).toBeLessThan(1.5 * 1.2);
  });
});

describe.each(Object.entries({ fleckTile, fibreTile }))("the drawing in %s", (_, tile) => {
  const svg = new DOMParser().parseFromString(
    decodeURIComponent(tile.slice("url(data:image/svg+xml,".length, -1)),
    "image/svg+xml",
  );

  it("draws one path in black and the same one turned round in white", () => {
    expect(svg.querySelector("parsererror")).toBeNull();
    expect(svg.querySelectorAll("path")).toHaveLength(1);
    const twin = svg.querySelector("use");
    expect(twin?.getAttribute("href")).toBe("#a");
    expect(twin?.getAttribute("fill") ?? twin?.getAttribute("stroke")).toBe("#fff");
    const size = svg.documentElement.getAttribute("width");
    expect(twin?.getAttribute("transform")).toBe(`matrix(-1 0 0 -1 ${size} ${size})`);
  });

  it("goes on at the other side with what crosses an edge", () => {
    const size = Number(svg.documentElement.getAttribute("width"));
    const d = svg.querySelector("path")?.getAttribute("d") ?? "";
    const starts = [...d.matchAll(/M(\S+) ([^a-z]+)([a-z][^M]*)/g)].map(
      ([, x, y, shape]) => [Number(x), Number(y), shape] as const,
    );
    const outside = starts.filter(([x, y]) => x < 0 || y < 0 || x > size || y > size);
    expect(outside.length).toBeGreaterThan(0);
    for (const [x, y, shape] of outside) {
      const [inX, inY] = [(x + size) % size, (y + size) % size];
      const own = starts.find(
        ([a, b, other]) => other === shape && Math.abs(a - inX) < 0.2 && Math.abs(b - inY) < 0.2,
      );
      expect(own, `${x} ${y}`).toBeDefined();
    }
  });
});
