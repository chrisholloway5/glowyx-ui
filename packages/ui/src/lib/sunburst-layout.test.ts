import { describe, expect, it } from "vitest";
import { type HierarchyRecord, hierarchy } from "./hierarchy-data.js";
import {
  RIM,
  sunburstName,
  sunburstPlace,
  sunburstRings,
  sunburstSector,
} from "./sunburst-layout.js";

const records = hierarchy({
  name: "All",
  children: [
    {
      name: "Home",
      children: [
        { name: "Rent", value: 60 },
        { name: "Power", value: 20 },
      ],
    },
    { name: "Food", value: 20 },
  ],
});
const named = (name: string) => records.find((record) => record.name === name) as HierarchyRecord;
const whole = { from: 0, to: 1, depth: 0, hole: 20, ring: 14 };

describe("sunburstRings", () => {
  it("fills the circle up to the rim, whatever the number of rings", () => {
    for (const count of [1, 2, 3, 4, 7]) {
      const { hole, ring } = sunburstRings(count);
      expect(hole + ring * count).toBeCloseTo(RIM);
      expect(hole).toBeGreaterThanOrEqual(14);
    }
    expect(sunburstRings(0)).toEqual(sunburstRings(1));
  });
});

describe("sunburstPlace", () => {
  it("lies inside its parent, after the larger ones", () => {
    expect(sunburstPlace(named("All"))).toEqual({ from: 0, to: 1, depth: 0 });
    expect(sunburstPlace(named("Home"))).toEqual({ from: 0, to: 0.8, depth: 1 });
    const power = sunburstPlace(named("Power"));
    expect(power.from).toBeCloseTo(0.6);
    expect(power.to).toBeCloseTo(0.8);
    expect(power.depth).toBe(2);
  });

  it("is empty where nothing has a value", () => {
    const [, child] = hierarchy({ name: "All", children: [{ name: "None" }] });
    expect(sunburstPlace(child as HierarchyRecord)).toEqual({ from: 0, to: 0, depth: 1 });
  });
});

describe("sunburstSector", () => {
  it("gives a child the angle of its share, in the ring of its depth", () => {
    expect(sunburstSector(sunburstPlace(named("Food")), whole)).toMatchObject({
      start: 288,
      end: 360,
      inner: 20,
      outer: 34,
    });
    expect(sunburstSector(sunburstPlace(named("Rent")), whole)).toMatchObject({
      start: 0,
      inner: 34,
      outer: 48,
    });
  });

  it("spreads an opened branch over the circle and leaves the others out", () => {
    const home = { from: 0, to: 0.8, depth: 1, hole: 26, ring: 22 };
    const rent = sunburstSector(sunburstPlace(named("Rent")), home);
    expect(rent?.start).toBe(0);
    expect(rent?.end).toBeCloseTo(270);
    expect(rent?.inner).toBe(26);
    expect(sunburstSector(sunburstPlace(named("Food")), home)).toBeNull();
    // The open branch is the middle now.
    expect(sunburstSector(sunburstPlace(named("Home")), home)).toBeNull();
  });

  it("draws nothing beyond the rim or in an empty view", () => {
    expect(sunburstSector({ from: 0, to: 1, depth: 9 }, whole)).toBeNull();
    expect(sunburstSector({ from: 0, to: 1, depth: 1 }, { ...whole, to: 0 })).toBeNull();
  });
});

describe("sunburstName", () => {
  /** The corners of the name's box in rem, around the middle of the plot. */
  function corners(text: string, sector: Parameters<typeof sunburstName>[1], width: number) {
    const { x, y, turn } = sunburstName(text, sector);
    const [w, h] = [0.56 * 0.6875 * text.length, 0.6875];
    const angle = (turn * Math.PI) / 180;
    return [-1, 1].flatMap((i) =>
      [-1, 1].map((j) => {
        const [dx, dy] = [(i * w) / 2, (j * h) / 2];
        return {
          x: (x / 100) * width + dx * Math.cos(angle) - dy * Math.sin(angle),
          y: (y / 100) * width + dx * Math.sin(angle) + dy * Math.cos(angle),
        };
      }),
    );
  }

  it("is never upside down", () => {
    for (let start = 0; start < 360; start += 7) {
      for (const size of [4, 60]) {
        const { turn } = sunburstName("name", { start, end: start + size, inner: 16, outer: 27 });
        expect(Math.abs(turn)).toBeLessThanOrEqual(90);
      }
    }
  });

  it("stays inside its slice at the width it asks for", () => {
    for (const [start, end] of [
      [0, 40],
      [100, 112],
      [170, 260],
      [350, 360],
    ] as const) {
      for (const text of ["tea", "groceries"]) {
        const sector = { start, end, inner: 16, outer: 27 };
        const { need } = sunburstName(text, sector);
        for (const { x, y } of corners(text, sector, need)) {
          const radius = Math.hypot(x, y);
          const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
          expect(radius).toBeGreaterThan(0.16 * need);
          expect(radius).toBeLessThan(0.27 * need);
          expect(angle).toBeGreaterThan(start);
          expect(angle).toBeLessThan(end);
        }
      }
    }
  });

  it("stands along a wide slice and outwards in a narrow one", () => {
    const ring = { inner: 16, outer: 27 };
    expect(sunburstName("groceries", { ...ring, start: 0, end: 90 }).turn).toBeCloseTo(45);
    expect(sunburstName("tea", { ...ring, start: 80, end: 90 }).turn).toBeCloseTo(-5);
  });

  it("asks for more room for a longer name, and for square signs", () => {
    const sector = { start: 0, end: 60, inner: 16, outer: 27 };
    const need = (text: string) => sunburstName(text, sector).need;
    expect(need("groceries and more")).toBeGreaterThan(need("groceries"));
    expect(need("食料品")).toBeGreaterThan(need("tea"));
    // The two widest letters are as wide as high, and half as wide again as an E.
    expect(need("WMWMWM")).toBeGreaterThan(need("EDEDED"));
  });
});
