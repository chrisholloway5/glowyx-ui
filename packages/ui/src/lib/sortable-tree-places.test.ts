import { describe, expect, it, vi } from "vitest";
import {
  choicesFor,
  countBelow,
  hasChoice,
  heightOf,
  mapTree,
  placeBetween,
  rowsWithout,
  rulesFor,
  type TreeRules,
} from "./sortable-tree-places.js";
import { flattenTree } from "./tree-data.js";

interface Page {
  id: string;
  children?: Page[];
}
/** a (a1, a2 (a21)), b, c (c1) */
const nodes: Page[] = [
  { id: "a", children: [{ id: "a1" }, { id: "a2", children: [{ id: "a21" }] }] },
  { id: "b" },
  { id: "c", children: [{ id: "c1" }] },
];
const map = mapTree(nodes);

/** Where `id` lands before the row `before`, or at the end, at about this level. */
function drop(
  id: string,
  before: string | null,
  level: number,
  rules: TreeRules<Page> = {},
  expanded: readonly string[] | true = true,
) {
  const rows = rowsWithout(flattenTree(nodes, { expanded }), map, id);
  const gap = before === null ? rows.length : rows.findIndex((row) => row.id === before);
  const { isAllowed } = rulesFor(map, id, rules);
  const place = placeBetween(nodes, map, rows, gap, id, level, isAllowed);
  return place && `${place.parent ?? "top"} ${place.index} at ${place.level}`;
}

it("counts the levels of a branch and what is below it", () => {
  expect([heightOf({ id: "x" }), heightOf(nodes[0] as Page)]).toEqual([1, 3]);
  expect([countBelow({ id: "x" }), countBelow(nodes[0] as Page)]).toEqual([0, 3]);
});

describe("placeBetween", () => {
  it("lets the level choose among what the neighbours allow", () => {
    // Between a21 and c: into a21, beside it, beside a2, or beside a.
    expect([9, 4, 3, 2, 1, -5].map((level) => drop("b", "c", level))).toEqual([
      "a21 0 at 4",
      "a21 0 at 4",
      "a2 1 at 3",
      "a 2 at 2",
      "top 1 at 1",
      "top 1 at 1",
    ]);
    // Above a row it can't be further out than that row.
    expect(drop("b", "a2", 1)).toBe("a 1 at 2");
    expect(drop("b", "a", 3)).toBe("top 0 at 1");
  });

  it("goes to the end of a closed branch, and to the start of an open one", () => {
    expect(drop("b", "c", 2, {}, [])).toBe("a 2 at 2");
    expect(drop("b", "a1", 2)).toBe("a 0 at 2");
  });

  it("counts without what moves, and never leads into it", () => {
    expect(drop("a1", null, 1)).toBe("top 3 at 1");
    expect(drop("a", "b", 2)).toBe("top 0 at 1");
    expect(drop("a", "c", 2)).toBe("b 0 at 2");
    expect(drop("a1", "a2", 2)).toBe("a 0 at 2");
  });

  it("counts the branch's own height for the deepest level", () => {
    expect(drop("c", "b", 4, { maxDepth: 3 })).toBe("a 2 at 2");
    expect(drop("b", "c", 4, { maxDepth: 3 })).toBe("a2 1 at 3");
    // A branch that is too deep already can still be put in order.
    expect(drop("a", "c", 1, { maxDepth: 2 })).toBe("top 1 at 1");
    expect(drop("a", "c", 2, { maxDepth: 2 })).toBe("top 1 at 1");
  });

  it("asks before it names a place, and takes the next best level", () => {
    const canMove = vi.fn((_: Page, parent: Page | null) => parent?.id === "a");
    expect(drop("b", "c", 4, { canMove })).toBe("a 2 at 2");
    expect(canMove).toHaveBeenCalledWith(nodes[1], nodes[0], 2);
    expect(drop("b", "a", 1, { canMove })).toBeUndefined();
    // Where it is already is always right.
    expect(drop("b", "c", 1, { canMove: () => false })).toBe("top 1 at 1");
  });
});

describe("choicesFor", () => {
  const read = (id: string, rules: TreeRules<Page> = {}) =>
    choicesFor(nodes, map, id, rules).map(
      ({ key, place, of }) =>
        `${key} ${place.parent ?? "top"} ${place.index}${of ? ` (${of})` : ""}`,
    );

  it("names every way that leads somewhere", () => {
    expect(read("a")).toEqual(["down top 1", "last top 2"]);
    expect(read("b")).toEqual(["up top 0", "down top 2", "in a 2 (a)"]);
    expect(read("c")).toEqual(["up top 1", "in b 0 (b)", "first top 0"]);
    expect(read("a2")).toEqual(["up a 0", "in a1 0 (a1)", "out top 1 (a)"]);
    expect(read("a21")).toEqual(["out a 2 (a2)"]);
  });

  it("names all that take it where the next steps are refused", () => {
    expect(read("b", { canMove: (_, parent) => parent?.id === "c" })).toEqual(["to c 1 (c)"]);
    expect(read("a21", { canMove: (_, parent) => !parent })).toEqual(["to top 3"]);
  });

  it("passes over what the rules forbid", () => {
    expect(read("b", { maxDepth: 1 })).toEqual(["up top 0", "down top 2"]);
    expect(read("c", { canMove: (_, parent, index) => !parent && index === 0 })).toEqual([
      "up top 0",
    ]);
    expect(read("b", { canMove: () => false })).toEqual([]);
  });

  it("tells whether there is any, and asks no further than the first", () => {
    const canMove = vi.fn(() => true);
    expect(hasChoice(nodes, map, "b", { canMove })).toBe(true);
    expect(canMove).toHaveBeenCalledTimes(2);
    expect(hasChoice(nodes, map, "b", { canMove: () => false })).toBe(false);
  });
});
