import { describe, expect, it } from "vitest";
import { hierarchy } from "./hierarchy-data.js";
import { type MarkStep, mapStep, matrixStep, ringStep, treeStep } from "./mark-steps.js";
import { partitionLayout } from "./partition-layout.js";
import { seeded } from "./seeded-random.js";

/** Where a row of keys leads. */
const walk = (step: MarkStep, from: number, ...keys: string[]) =>
  keys.reduce((at, key) => step(at, key) ?? Number.NaN, from);

const [UP, DOWN, LEFT, RIGHT] = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] as const;

describe("matrixStep", () => {
  // 0 1 2 / 3 4 5 / 6 7 8 / 9 10 11
  const step = matrixStep({ rows: 4, columns: 3 });

  it("goes along the rows and the columns", () => {
    expect(step(4, UP)).toBe(1);
    expect(step(4, DOWN)).toBe(7);
    expect(step(4, LEFT)).toBe(3);
    expect(step(4, RIGHT)).toBe(5);
  });

  it("stops at the edges, and doesn't leave the key to the slider there", () => {
    expect(step(1, UP)).toBe(1);
    expect(step(10, DOWN)).toBe(10);
    expect(step(3, LEFT)).toBe(3);
    expect(step(5, RIGHT)).toBe(5);
  });

  it("goes to the ends of the row, and with Ctrl to the first and last cell", () => {
    expect(step(4, "Home")).toBe(3);
    expect(step(4, "End")).toBe(5);
    expect(step(4, "Control+Home")).toBe(0);
    expect(step(4, "Control+End")).toBe(11);
  });

  it("goes a tenth of the rows with the Page keys, but one at least", () => {
    expect(step(4, "PageDown")).toBe(7);
    expect(step(1, "PageUp")).toBe(1);
    const tall = matrixStep({ rows: 50, columns: 2 });
    expect(tall(1, "PageDown")).toBe(11);
    expect(tall(95, "PageDown")).toBe(99);
  });

  it("follows the picture in a right-to-left page", () => {
    const mirrored = matrixStep({ rows: 4, columns: 3, rtl: true });
    expect(mirrored(4, LEFT)).toBe(5);
    expect(mirrored(4, RIGHT)).toBe(3);
    expect(mirrored(3, RIGHT)).toBe(3);
    // Where a row begins doesn't depend on the side.
    expect(mirrored(4, "Home")).toBe(3);
  });

  it("goes with the Page keys to the next filled cell where it knows which are", () => {
    const sparse = matrixStep({ rows: 4, columns: 3, filled: (i) => [2, 3, 9].includes(i) });
    expect(walk(sparse, 0, "PageDown")).toBe(2);
    expect(walk(sparse, 0, "PageDown", "PageDown", "PageDown")).toBe(9);
    expect(sparse(9, "PageDown")).toBe(9);
    expect(sparse(9, "PageUp")).toBe(3);
    // The arrows still go everywhere.
    expect(sparse(4, RIGHT)).toBe(5);
  });

  it("passes over places without a cell", () => {
    // x . x / . . x / x x .
    const step = matrixStep({ rows: 3, columns: 3, places: [0, 2, 5, 6, 7] });
    expect(step(0, RIGHT)).toBe(1);
    expect(step(0, DOWN)).toBe(3);
    expect(step(2, LEFT)).toBe(2);
    expect(step(2, DOWN)).toBe(2);
    expect(step(3, "End")).toBe(4);
    expect(step(4, UP)).toBe(4);
    expect(step(1, "Control+End")).toBe(4);
    expect(step(4, "PageUp")).toBe(4);
  });

  it("walks marks that are read by columns", () => {
    // Weeks as columns, days as rows: the slider goes 0 1 2 down the first one.
    const step = matrixStep({ rows: 3, columns: 2, places: [2, 4, 1, 3, 5] });
    expect(step(0, RIGHT)).toBe(3);
    expect(step(0, UP)).toBe(0);
    expect(step(2, LEFT)).toBe(2);
    expect(step(0, "Control+Home")).toBe(0);
  });

  it("leaves other keys and marks that aren't there to the slider", () => {
    expect(step(4, "Backspace")).toBeNull();
    expect(step(12, LEFT)).toBeNull();
    expect(step(-1, LEFT)).toBeNull();
    expect(matrixStep({ rows: 0, columns: 0 })(0, RIGHT)).toBeNull();
  });
});

describe("ringStep", () => {
  const root = {
    name: "Home",
    children: [
      {
        name: "a",
        children: [
          { name: "a1", value: 3 },
          { name: "a2", value: 1 },
        ],
      },
      { name: "b", value: 3 },
      { name: "c", children: [{ name: "c1", value: 1 }] },
    ],
  };
  const marks = partitionLayout(hierarchy(root)[0] as never, { to: 360 }).slice(1);
  const names = marks.map(({ id }) => id.split("/").pop());
  const step = ringStep(marks);
  const to = (from: string, ...keys: string[]) => names[walk(step, names.indexOf(from), ...keys)];

  it("goes round a ring and past its end", () => {
    expect(names).toEqual(["a", "a1", "a2", "b", "c", "c1"]);
    expect(to("a", RIGHT)).toBe("b");
    expect(to("c", RIGHT)).toBe("a");
    expect(to("a", LEFT)).toBe("c");
    expect(to("a2", RIGHT)).toBe("c1");
  });

  it("goes outwards to the largest part and back in", () => {
    expect(to("a", UP)).toBe("a1");
    expect(to("a2", DOWN)).toBe("a");
    expect(to("c1", DOWN)).toBe("c");
    expect(to("b", UP)).toBe("b");
    expect(to("b", DOWN)).toBe("b");
  });

  it("goes to the ends of its ring", () => {
    expect(to("a2", "Home")).toBe("a1");
    expect(to("a1", "End")).toBe("c1");
    expect(to("b", "Control+End")).toBe("c1");
    expect(to("b", "Control+Home")).toBe("a");
  });

  it("stops at the ends of an open arc", () => {
    const open = ringStep(marks, { wrap: false });
    expect(open(names.indexOf("c"), RIGHT)).toBe(names.indexOf("c"));
    expect(open(0, LEFT)).toBe(0);
  });

  it("passes a ring with nothing at this angle", () => {
    // Two spokes with three parts each, and the middle one of the first is 0.
    const stacks = [
      { level: 0, start: 0, end: 1 },
      { level: 2, start: 0, end: 1 },
      { level: 0, start: 1, end: 2 },
      { level: 1, start: 1, end: 2 },
      { level: 2, start: 1, end: 2 },
    ];
    expect(ringStep(stacks)(0, UP)).toBe(1);
    expect(ringStep(stacks)(1, DOWN)).toBe(0);
    expect(ringStep(stacks)(1, UP)).toBe(1);
  });

  it("stays on a ring's only mark, and leaves other keys to the slider", () => {
    const one = ringStep([{ level: 1, start: 0, end: 360 }]);
    expect(one(0, RIGHT)).toBe(0);
    expect(one(0, "PageUp")).toBeNull();
    expect(ringStep([])(0, RIGHT)).toBeNull();
  });
});

describe("treeStep", () => {
  const root = {
    name: "World",
    children: [
      {
        name: "Asia",
        children: [
          { name: "Japan", value: 5 },
          { name: "Korea", value: 4 },
        ],
      },
      {
        name: "Europe",
        children: [
          { name: "France", value: 3 },
          { name: "Malta", value: 0.01 },
        ],
      },
      { name: "Atlantis", value: 1 },
    ],
  };
  const marks = partitionLayout(hierarchy(root)[0] as never, { least: 0.005 });
  const names = marks.map(({ id }) => id.split("/").pop());
  const to = (step: MarkStep, from: string, key: string) =>
    names[step(names.indexOf(from), key) ?? -1];

  it("goes in, out and along the level", () => {
    const step = treeStep(marks);
    expect(names).toEqual(["", "Asia", "Japan", "Korea", "Europe", "France", "Malta", "Atlantis"]);
    expect(to(step, "Asia", DOWN)).toBe("Japan");
    expect(to(step, "Korea", DOWN)).toBe("Korea");
    expect(to(step, "Korea", UP)).toBe("Asia");
    expect(to(step, "Asia", RIGHT)).toBe("Europe");
    // From one branch into the next, as the picture has them side by side.
    expect(to(step, "Korea", RIGHT)).toBe("France");
    expect(to(step, "France", LEFT)).toBe("Korea");
    expect(to(step, "Atlantis", RIGHT)).toBe("Atlantis");
    expect(to(step, "", UP)).toBe("");
  });

  it("goes to the ends of a branch and of the whole", () => {
    const step = treeStep(marks);
    expect(to(step, "Korea", "Home")).toBe("Japan");
    expect(to(step, "Asia", "End")).toBe("Atlantis");
    expect(to(step, "France", "Control+Home")).toBe("");
    expect(to(step, "France", "Control+End")).toBe("Atlantis");
    expect(step(1, "Backspace")).toBeNull();
    expect(step(99, UP)).toBeNull();
  });

  it("follows a tree that grows upwards or sideways", () => {
    const up = treeStep(marks, { direction: "up" });
    expect(to(up, "Asia", UP)).toBe("Japan");
    expect(to(up, "Japan", DOWN)).toBe("Asia");
    const right = treeStep(marks, { direction: "right" });
    expect(to(right, "Asia", RIGHT)).toBe("Japan");
    expect(to(right, "Japan", LEFT)).toBe("Asia");
    expect(to(right, "Japan", DOWN)).toBe("Korea");
  });

  it("follows the picture in a right-to-left page", () => {
    expect(to(treeStep(marks, { rtl: true }), "Asia", LEFT)).toBe("Europe");
    const sideways = treeStep(marks, { direction: "right", rtl: true });
    expect(to(sideways, "Asia", LEFT)).toBe("Japan");
    expect(to(sideways, "Asia", DOWN)).toBe("Europe");
  });

  it("finds the parent among marks that leave some out, and never somebody else's", () => {
    const leaves = marks.filter(({ open }) => !open);
    const step = treeStep(leaves);
    const at = leaves.findIndex(({ id }) => id.endsWith("France"));
    expect(step(at, UP)).toBe(at);
  });

  it("goes into no other branch from a mark without children", () => {
    const atlas = {
      name: "World",
      children: [
        { name: "Atlantis", value: 9 },
        { name: "Asia", children: [{ name: "Japan", value: 5 }] },
      ],
    };
    // Asia has no mark of its own, so that Japan comes right after Atlantis.
    const leaves = partitionLayout(hierarchy(atlas)[0] as never).filter(({ open }) => !open);
    expect(leaves.map(({ level }) => level)).toEqual([1, 2]);
    expect(treeStep(leaves)(0, DOWN)).toBe(0);
  });

  it("goes out of small parts that were merged", () => {
    const merged = partitionLayout(hierarchy(root)[0] as never, { least: 0.3 });
    const rest = merged.findIndex((mark) => mark.merged);
    expect(rest).toBeGreaterThan(0);
    expect(merged[treeStep(merged)(rest, UP) ?? -1]?.node).toBe(merged[rest]?.parent);
  });
});

describe("mapStep", () => {
  const tile = (column: number, row: number) => ({ x: column, y: row });

  /** The places that can't be reached from some other one by the arrows. */
  const unreachable = (points: readonly ({ x: number; y: number } | null)[]) => {
    const step = mapStep(points);
    const places = points.flatMap((point, i) => (point ? [i] : []));
    return places.filter((start) => {
      const met = new Set([start]);
      for (const at of met) {
        for (const key of [UP, DOWN, LEFT, RIGHT]) met.add(step(at, key) as number);
      }
      return met.size < places.length;
    });
  };

  it("goes to the nearest place that way", () => {
    const step = mapStep([tile(0, 0), tile(1, 0), tile(2, 0), tile(1, 1)]);
    expect(step(1, RIGHT)).toBe(2);
    expect(step(1, LEFT)).toBe(0);
    expect(step(1, DOWN)).toBe(3);
    expect(step(3, UP)).toBe(1);
  });

  it("prefers straight ahead to a little nearer at the side", () => {
    const step = mapStep([tile(0, 0), tile(1.2, 1), tile(2.5, 0), tile(1.2, 2)]);
    expect(step(0, RIGHT)).toBe(2);
  });

  it("stays where nothing lies that way, and leaves other keys to the slider", () => {
    const step = mapStep([tile(0, 0), tile(5, 1)]);
    expect(step(0, LEFT)).toBe(0);
    expect(step(0, DOWN)).toBe(0);
    expect(step(0, "Home")).toBeNull();
    expect(step(2, LEFT)).toBeNull();
  });

  it("passes over marks without a place, and never starts from one", () => {
    const step = mapStep([tile(0, 0), null, tile(3, 0), { x: Number.NaN, y: 0 }]);
    expect(step(0, RIGHT)).toBe(2);
    expect(step(1, RIGHT)).toBeNull();
  });

  it("measures its quarters by the map's shape", () => {
    // Twice as wide as high: 20% to the side is as far as 40% down.
    const points = [tile(50, 50), tile(70, 80)];
    expect(mapStep(points)(0, DOWN)).toBe(1);
    expect(mapStep(points, { aspect: 2 })(0, RIGHT)).toBe(1);
  });

  it("reaches the middle of four corners, which straight steps alone pass by", () => {
    const points = [tile(0, 0), tile(2, 0), tile(0, 2), tile(2, 2), tile(1, 1)];
    expect(unreachable(points)).toEqual([]);
  });

  it("reaches every place from every other, wherever they lie", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const random = seeded(seed);
      // Some on a grid, with many at one distance and some in one place, and some anywhere.
      const place = () => (seed % 2 ? Math.floor(random() * 7) : random() * 100);
      const points = Array.from({ length: 5 + seed }, () => ({ x: place(), y: place() }));
      expect(unreachable(points), `seed ${seed}`).toEqual([]);
    }
  });
});
