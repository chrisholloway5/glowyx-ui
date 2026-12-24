import { describe, expect, it } from "vitest";
import { drawnSums, extremesOf, readHeatmap, valueWriter } from "./heatmap-values.js";

const read = (data: readonly object[], options: Partial<Parameters<typeof readHeatmap>[1]> = {}) =>
  readHeatmap(data, { index: "day", idKey: "day", keys: ["a", "b"], locale: "en-US", ...options });

describe("valueWriter", () => {
  it("writes the plural form that belongs to the number", () => {
    const label = { one: "{value} order", other: "{value} orders" };
    const { full, plain } = valueWriter([1, 1200], { locale: "en-US", label });
    expect([full(0), full(1), full(1200), plain(1200)]).toEqual([
      "0 orders",
      "1 order",
      "1,200 orders",
      "1,200",
    ]);
    const polish = { one: "{value} plik", few: "{value} pliki", other: "{value} plików" };
    const files = valueWriter([1, 5], { locale: "pl", label: polish }).full;
    expect([files(1), files(3), files(5)]).toEqual(["1 plik", "3 pliki", "5 plików"]);
  });

  it("takes one text for every number, and never writes -0", () => {
    expect(valueWriter([4], { locale: "en-US", label: "{value} km" }).full(-0)).toBe("0 km");
    expect(valueWriter([4], { locale: "en-US" }).full(4)).toBe("4");
  });
});

describe("readHeatmap", () => {
  it("tells zero from a missing value", () => {
    const view = read([
      { day: "Mon", a: 0, b: null },
      { day: "Tue", a: 10 },
    ]);
    expect(view.cellAt(0, 0)).toMatchObject({ text: "0", fill: view.scale.colors[0] });
    expect(view.cellAt(0, 0).missing).toBeUndefined();
    expect(view.cellAt(0, 1)).toEqual({ missing: true });
    expect(view.textAt(1, 1)).toBeNull();
    expect([view.missing, view.empty]).toEqual([true, false]);
  });

  it("gives a cell the text colour of its own step", () => {
    const view = read([{ day: "Mon", a: 0, b: 100 }]);
    for (const [column, step] of [
      [0, 0],
      [1, 4],
    ] as const) {
      expect(view.cellAt(0, column).fill).toBe(view.scale.colors[step]);
      expect(view.cellAt(0, column).onFill).toBe(view.scale.onColors[step]);
    }
  });

  it("leaves missing values out of the sums, and shares them out by the largest", () => {
    const { sums } = read([
      { day: "Mon", a: 10, b: null },
      { day: "Tue", a: 10, b: 30 },
      { day: "Wed" },
    ]);
    expect(sums.rows).toEqual([
      { text: "10", share: 0.25 },
      { text: "40", share: 1 },
      { text: null, share: 0 },
    ]);
    expect(drawnSums(sums.rows)[2]).toEqual({ text: "–", share: 0 });
    expect(sums.columns.map(({ text }) => text)).toEqual(["20", "30"]);
    expect(sums.all).toBe("50");
  });

  it("lets the area of a circle follow the value, away from the middle of a diverging scale", () => {
    const view = read([{ day: "Mon", a: 25, b: 100 }]);
    expect([view.cellAt(0, 0).size, view.cellAt(0, 1).size]).toEqual([0.5, 1]);
    const apart = read([{ day: "Mon", a: 90, b: 110 }], {
      scale: { type: "diverging", midpoint: 100 },
    });
    expect([apart.cellAt(0, 0).size, apart.cellAt(0, 1).size]).toEqual([1, 1]);
    expect(read([{ day: "Mon", a: 0, b: 0 }]).cellAt(0, 0).size).toBe(0);
  });

  it("reads kinds, and takes one that nobody knows for missing", () => {
    const view = read([{ day: "Mon", a: "full", b: "typo" }], {
      kinds: [
        { key: "none", label: "None" },
        { key: "full", label: "Full access", mark: "F" },
      ],
    });
    expect(view.cellAt(0, 0).text).toBe("F");
    expect(view.textAt(0, 0)).toBe("Full access");
    expect(view.cellAt(0, 1)).toEqual({ missing: true });
    expect(view.empty).toBe(false);
  });

  it("keeps rows of one name apart", () => {
    const { rows } = read([{ day: "Mon" }, { day: "Mon" }]);
    expect(new Set(rows.map(({ id }) => id)).size).toBe(2);
    expect(rows.map(({ label }) => label)).toEqual(["Mon", "Mon"]);
    // A name that looks like one of those that are made up.
    const mixed = read([{ day: "Mon" }, { day: "Mon" }, { day: "Mon (2)" }]).rows;
    expect(new Set(mixed.map(({ id }) => id)).size).toBe(3);
  });

  it("knows when there is nothing", () => {
    expect(read([]).empty).toBe(true);
    expect(read([{ day: "Mon", a: null }]).empty).toBe(true);
  });
});

describe("extremesOf", () => {
  it("finds the first of the highest and of the lowest values", () => {
    const places = extremesOf([
      [null, 4, 9],
      [9, -2, -2],
    ]);
    expect(places).toMatchObject([
      { row: 0, column: 2 },
      { row: 1, column: 1 },
    ]);
    expect(extremesOf([[null], []])).toEqual([]);
  });
});
