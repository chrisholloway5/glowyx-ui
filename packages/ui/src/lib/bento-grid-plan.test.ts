import { describe, expect, it } from "vitest";
import { type BentoSpan, closePlan, planTiles, readPlan } from "./bento-grid-plan.js";

const sizes = {
  sm: { columns: 1, rows: 1 },
  wide: { columns: 2, rows: 1 },
  tall: { columns: 1, rows: 2 },
  lg: { columns: 2, rows: 2 },
} as const;
const of = (...names: (keyof typeof sizes)[]) => names.map((name) => sizes[name]);
const written = (spans: readonly BentoSpan[]) =>
  spans.map(({ columns, rows }) => `${columns}x${rows}`).join(" ");

/** Lays them as CSS does without `dense`, and says which tile each cell has. */
function lay(spans: readonly BentoSpan[], columns: number) {
  const cells = new Map<string, number>();
  let [row, column, rows] = [0, 0, 0];
  for (const [tile, span] of spans.entries()) {
    const taken = () => {
      for (let y = 0; y < span.rows; y++)
        for (let x = 0; x < span.columns; x++)
          if (column + x >= columns || cells.has(`${row + y} ${column + x}`)) return true;
      return false;
    };
    while (taken()) {
      column++;
      if (column >= columns) [row, column] = [row + 1, 0];
    }
    for (let y = 0; y < span.rows; y++)
      for (let x = 0; x < span.columns; x++) cells.set(`${row + y} ${column + x}`, tile);
    rows = Math.max(rows, row + span.rows);
  }
  return { cells, rows };
}

/** The same numbers in the same order on every computer. */
function* dice(seed: number): Generator<number, never> {
  let state = seed;
  for (;;) {
    state = (state * 48271) % 2147483647;
    yield state / 2147483647;
  }
}

describe("planTiles", () => {
  it.each([
    [1, "1x2 1x1 1x1 1x1 1x1"],
    [2, "2x2 1x1 1x1 1x1 1x1"],
    [3, "2x2 1x1 1x1 1x1 2x1"],
    [4, "2x2 1x1 1x1 1x1 1x1"],
    [6, "2x2 1x1 1x1 1x1 1x1"],
  ])("closes a large tile and four small ones in %i columns", (columns, spans) => {
    const plan = planTiles(of("lg", "sm", "sm", "sm", "sm"), columns);
    expect(plan.hole).toBeUndefined();
    if (columns < 6) expect(written(plan.spans)).toBe(spans);
  });

  it("gives the room at the end of a row to the last tile in it", () => {
    expect(written(planTiles(of("sm", "wide", "sm"), 2).spans)).toBe("2x1 2x1 2x1");
    expect(written(planTiles(of("sm", "sm", "sm", "sm", "sm"), 4).spans)).toBe(
      "1x1 1x1 1x1 1x1 4x1",
    );
  });

  it("gives the room below a tile to that tile", () => {
    // The second tall one reaches into a row that has nothing else.
    expect(written(planTiles(of("sm", "tall"), 2).spans)).toBe("1x2 1x2");
  });

  it("lets one tile alone have it all, and does nothing without any", () => {
    expect(planTiles(of("sm"), 4)).toEqual({ spans: [{ columns: 4, rows: 1 }] });
    expect(planTiles([], 4)).toEqual({ spans: [] });
  });

  it("never makes a tile wider than the grid", () => {
    expect(written(planTiles([{ columns: 9, rows: 1 }], 3).spans)).toBe("3x1");
  });

  it("keeps the sizes, and the holes, when it isn't to fill", () => {
    const plan = planTiles(of("sm", "wide", "sm"), 2, { fill: false });
    expect(written(plan.spans)).toBe("1x1 2x1 1x1");
    expect(plan.hole).toEqual({ row: 0, column: 1, tile: 1 });
    expect(planTiles(of("sm", "sm", "sm"), 2, { fill: false }).hole).toEqual({
      row: 1,
      column: 1,
      tile: undefined,
    });
  });

  it("says where a hole stays that no tile beside it can take whole", () => {
    // Four that go round one cell, as the sails of a mill.
    const plan = planTiles(of("wide", "tall", "tall", "wide"), 3);
    expect(plan.hole).toEqual({ row: 1, column: 1, tile: 3 });
  });

  it("agrees with the browser about where they lie, and overlaps none", () => {
    const next = dice(7);
    const names = Object.keys(sizes) as (keyof typeof sizes)[];
    let closed = 0;
    for (let round = 0; round < 400; round++) {
      const columns = 2 + Math.floor(next.next().value * 5);
      const tiles = Array.from(
        { length: 1 + Math.floor(next.next().value * 11) },
        () => sizes[names[Math.floor(next.next().value * names.length)] ?? "sm"],
      );
      const { spans, hole } = planTiles(tiles, columns);
      const { cells, rows } = lay(spans, columns);
      const area = spans.reduce((sum, span) => sum + span.columns * span.rows, 0);
      expect(cells.size).toBe(area);
      expect(cells.size === rows * columns).toBe(hole === undefined);
      // Nobody has moved: each still begins where it did before it grew.
      const before = lay(
        tiles.map((tile) => ({ ...tile, columns: Math.min(tile.columns, columns) })),
        columns,
      );
      const starts = (all: Map<string, number>) =>
        [...new Map([...all].reverse().map(([at, tile]) => [tile, at]))].sort();
      expect(starts(cells)).toEqual(starts(before.cells));
      if (!hole) closed++;
    }
    expect(closed).toBeGreaterThan(380);
  });
});

describe("readPlan", () => {
  it("reads names by columns, however many spaces are between them", () => {
    expect(readPlan(["big  big a", " big big . "])).toEqual([
      ["big", "big", "a"],
      ["big", "big", "."],
    ]);
  });

  it.each([
    [[], "it is empty"],
    [["  "], "it is empty"],
    [["a b", "c"], "its rows 1 and 2 have 2 and 1 names"],
    [["a a", "a b"], '"a" is no rectangle in it'],
    [["a b a"], '"a" is no rectangle in it'],
    [["a;color:red b"], '"a;color:red" is no name: take letters, digits and dashes'],
    [["1 2"], '"1" is no name: take letters, digits and dashes'],
    [["auto b"], '"auto" is no name: take letters, digits and dashes'],
  ])("says what is wrong with %j", (rows, fault) => {
    expect(readPlan(rows)).toBe(fault);
  });

  it("takes names in any script", () => {
    expect(readPlan(["größe größe", "地図 b"])).toEqual([
      ["größe", "größe"],
      ["地図", "b"],
    ]);
  });
});

describe("closePlan", () => {
  const plan = [
    ["big", "big", "a", "b"],
    ["big", "big", "c", "c"],
    ["foot", "foot", "foot", "foot"],
  ];
  const close = (...tiles: string[]) =>
    closePlan(plan, new Set(tiles)).map((line) => line.join(" "));

  it("leaves a plan alone that has all its tiles", () => {
    expect(close("big", "a", "b", "c", "foot")).toEqual(plan.map((line) => line.join(" ")));
  });

  it("lets the one beside a missing tile have its room", () => {
    expect(close("big", "a", "c", "foot")).toEqual([
      "big big a a",
      "big big c c",
      "foot foot foot foot",
    ]);
    expect(close("big", "b", "c", "foot")).toEqual([
      "big big b b",
      "big big c c",
      "foot foot foot foot",
    ]);
  });

  it("lets those above or below have it when nobody beside it can", () => {
    expect(close("big", "a", "b", "foot")).toEqual([
      "big big a b",
      "big big a b",
      "foot foot foot foot",
    ]);
  });

  it("takes out a row or a column that has lost all its tiles", () => {
    expect(close("big", "a", "b", "c")).toEqual(["big big a b", "big big c c"]);
    expect(close("big")).toEqual(["big big", "big big"]);
  });

  it("shares out the room of a large one among those beside it", () => {
    expect(close("a", "b", "c", "foot")).toEqual(["a a a b", "c c c c", "foot foot foot foot"]);
  });

  it("keeps a cell that is empty on purpose", () => {
    expect(closePlan([["a", ".", "b"]], new Set(["a"]))).toEqual([["a", "."]]);
    expect(closePlan([["a", ".", "b", "c"]], new Set(["a", "c"]))).toEqual([["a", ".", "c"]]);
  });

  it("has nothing left without tiles", () => {
    expect(closePlan(plan, new Set())).toEqual([]);
  });
});
