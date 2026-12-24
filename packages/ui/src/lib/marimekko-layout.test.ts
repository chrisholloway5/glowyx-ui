import { describe, expect, it } from "vitest";
import { marimekkoLayout, placeNames, spacedNames } from "./marimekko-layout.js";

describe("marimekkoLayout", () => {
  it("gives each part its true share of the area", () => {
    const values = [
      [30, 10],
      [30, 0],
      [20, 10],
    ];
    const { columns, ticks } = marimekkoLayout(values, 2, undefined, "share");
    expect(columns.map(({ at, wide }) => [at, wide])).toEqual([
      [0, 80],
      [80, 20],
    ]);
    for (const { wide, parts } of columns) {
      for (const { series, column, tall, total } of parts) {
        const value = values[series]?.[column] ?? 0;
        expect((wide * tall) / 10_000).toBeCloseTo(value / 100);
        expect(total).toBeCloseTo(value / 100);
      }
    }
    expect(columns[1]?.parts.map(({ series, from }) => [series, from])).toEqual([
      [0, 0],
      [2, 50],
    ]);
    expect(ticks).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it("takes the widths from another number", () => {
    const { columns } = marimekkoLayout([[1, 9]], 2, [300, 100], "share");
    expect(columns.map(({ wide }) => wide)).toEqual([75, 25]);
    expect(columns[1]?.parts[0]).toMatchObject({ share: 1, total: 0.25, tall: 100 });
  });

  it("keeps real heights below a round number", () => {
    const { columns, ticks } = marimekkoLayout([[80, 45]], 2, [1, 3], "value");
    expect(ticks[0]).toBe(0);
    const top = ticks.at(-1) ?? 0;
    expect(top).toBeGreaterThanOrEqual(80);
    expect(columns[0]?.parts[0]?.tall).toBeCloseTo((80 / top) * 100);
    // Without sizes a price is a height and not a width as well.
    const even = marimekkoLayout([[80, 45]], 2, undefined, "value");
    expect(even.columns.map(({ wide }) => wide)).toEqual([50, 50]);
  });

  it("divides nothing by zero, and draws nothing below it", () => {
    const { columns } = marimekkoLayout([[10, 0, -5, null]], 4, undefined, "share");
    expect(columns.map(({ wide, parts }) => [wide, parts.length])).toEqual([
      [100, 1],
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    const none = marimekkoLayout([[0, null]], 2, undefined, "share");
    expect(none.columns.every(({ share, at }) => share === 0 && at === 0)).toBe(true);
    // Wide, but with nothing in it.
    const hollow = marimekkoLayout([[1, 0]], 2, [1, 1], "share");
    expect(hollow.columns[1]).toMatchObject({ at: 50, wide: 50, parts: [] });
  });
});

describe("placeNames", () => {
  const columns = [
    { at: 0, wide: 60 },
    { at: 60, wide: 30 },
    { at: 90, wide: 5 },
    { at: 95, wide: 5 },
  ];
  const widths = (...all: number[]) => all.map((width) => [width, width + 10] as const);

  it("moves a name that is too wide for its column to the line above, over the column", () => {
    const names = placeNames(columns, widths(50, 50, 50, 20), 400);
    expect(names[0]).toEqual({ line: 0, left: 0, width: 240 });
    expect(names[1]).toEqual({ line: 0, left: 240, width: 120 });
    expect(names[3]).toMatchObject({ line: 0 });
    const above = names[2];
    expect(above?.line).toBe(1);
    expect(above?.left).toBeLessThanOrEqual(370);
    expect((above?.left ?? 0) + (above?.width ?? 0)).toBeGreaterThanOrEqual(370);
    expect((above?.left ?? 0) + (above?.width ?? 0)).toBeLessThanOrEqual(400);
  });

  it("lets no two of them touch, and leaves out the one without a place", () => {
    const names = placeNames(columns, widths(50, 50, 60, 60), 400);
    const [a, b] = [names[2], names[3]];
    // Both would have to stand over the last forty pixels.
    expect([a?.line, b]).toEqual([1, null]);
    expect(placeNames(columns, widths(50, 50, 200, 200), 400).slice(2)).toContain(null);
  });

  it("cuts a name short that is wider than all there is", () => {
    expect(placeNames([{ at: 0, wide: 100 }], widths(900), 300)).toEqual([
      { line: 0, left: 0, width: 300 },
    ]);
  });
});

it("keeps names in rows a line apart, the larger rows first", () => {
  const rows = [
    { at: 0, wide: 50 },
    { at: 50, wide: 4 },
    { at: 54, wide: 6 },
    { at: 60, wide: 40 },
  ];
  expect(spacedNames(rows, 16, 200)).toEqual([true, false, true, true]);
});
