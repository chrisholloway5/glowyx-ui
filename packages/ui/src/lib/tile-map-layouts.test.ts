import { describe, expect, it } from "vitest";
import { mapStep } from "./mark-steps.js";
import {
  layTiles,
  matchTiles,
  type TilePlace,
  tileLayouts,
  tileUnder,
} from "./tile-map-layouts.js";

const layouts = Object.entries(tileLayouts);
const states = tileLayouts["us-states"];
const place = (id: string, column: number, row: number): TilePlace => ({
  id,
  name: `The ${id}`,
  short: id.slice(0, 2),
  column,
  row,
});

describe("tileLayouts", () => {
  it.each(layouts)("%s gives each place a code, a name and a tile of its own", (_, places) => {
    for (const key of ["id", "name", "short"] as const) {
      expect(new Set(places.map((one) => one[key])).size).toBe(places.length);
      expect(places.every((one) => one[key].length > 1)).toBe(true);
    }
    expect(new Set(places.map(({ column, row }) => `${column} ${row}`)).size).toBe(places.length);
    expect(places.every(({ column, row }) => column >= 0 && row >= 0)).toBe(true);
  });

  it("has all states and 41 countries, and none is wider than eleven tiles", () => {
    expect(states).toHaveLength(51);
    expect(states[0]).toEqual({ id: "AK", name: "Alaska", short: "AK", column: 0, row: 0 });
    expect(tileLayouts.europe).toHaveLength(41);
    expect(tileLayouts.europe.find(({ id }) => id === "GB")).toMatchObject({
      name: "United Kingdom",
      short: "UK",
    });
    for (const [, places] of layouts)
      expect(layTiles(places, false).across).toBeLessThanOrEqual(11);
  });

  it.each(layouts)("%s can be walked by the arrows, with either tile", (_, places) => {
    for (const hexagon of [false, true]) {
      const { tiles, across, down } = layTiles(places, hexagon);
      const step = mapStep(
        tiles.map(({ left, top }) => ({ x: left, y: top })),
        { aspect: across / down },
      );
      const met = new Set([0]);
      for (const at of met) {
        for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
          met.add(step(at, key) as number);
        }
      }
      expect(met.size).toBe(places.length);
    }
  });
});

describe("layTiles", () => {
  it("fills the map without empty edges", () => {
    const { tiles, across, down } = layTiles([place("A", 3, 5), place("B", 4, 6)], false);
    expect([across, down]).toEqual([2, 2]);
    expect(tiles).toEqual([
      { left: 0, top: 0, width: 50, height: 50 },
      { left: 50, top: 50, width: 50, height: 50 },
    ]);
  });

  it("moves odd rows of hexagons by half a tile, into the row above", () => {
    const { tiles, across, down } = layTiles([place("A", 0, 0), place("B", 0, 1)], true);
    expect(across).toBe(1.5);
    expect(down).toBeCloseTo(2.0207, 3);
    expect(tiles[1]?.left).toBeCloseTo(33.333, 2);
    expect(tiles[1]?.top).toBeLessThan(tiles[0]?.height ?? 0);
  });
});

describe("tileUnder", () => {
  const square = layTiles([place("A", 0, 0), place("B", 1, 1)], false);
  const box = { width: 200, height: 200 };

  it("finds the tile, and nothing where there is none", () => {
    expect(tileUnder({ x: 10, y: 10, ...box }, square)).toBe(0);
    expect(tileUnder({ x: 150, y: 150, ...box }, square)).toBe(1);
    expect(tileUnder({ x: 150, y: 10, ...box }, square)).toBeNull();
  });

  it("knows the slanted sides of hexagons", () => {
    const grid = layTiles([place("A", 0, 0), place("B", 0, 1)], true);
    const size = { width: 150, height: grid.down * 100 };
    // Just left and right of the side between the two, at the same height.
    expect(tileUnder({ x: 60, y: 90, ...size }, grid)).toBe(0);
    expect(tileUnder({ x: 90, y: 98, ...size }, grid)).toBe(1);
    expect(tileUnder({ x: 2, y: 2, ...size }, grid)).toBeNull();
  });
});

describe("matchTiles", () => {
  it("takes a code, a short name or a name, whatever the capitals", () => {
    const rows = ["gb", " France ", "XX", "UK", "de", "XX", ""];
    const { rowOf, unknown } = matchTiles(tileLayouts.europe, rows);
    const row = (id: string) => rowOf[tileLayouts.europe.findIndex((one) => one.id === id)];
    expect(row("GB")).toBe(0);
    expect(row("FR")).toBe(1);
    expect(row("DE")).toBe(4);
    expect(row("ES")).toBeNull();
    expect(unknown).toEqual([{ code: "XX", row: 2 }]);
  });
});
