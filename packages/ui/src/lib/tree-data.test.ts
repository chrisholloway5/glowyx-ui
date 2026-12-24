import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  flattenTree,
  isDescendant,
  moveNode,
  type TreeNode,
  type TreeRow,
  treeFromParents,
  treeFromPaths,
} from "./tree-data.js";

const warn = vi.spyOn(console, "warn");
beforeEach(() => warn.mockReset());
afterEach(() => vi.unstubAllEnvs());

const leaf = (id: string): TreeNode => ({ id, label: id.toUpperCase() });
const branch = (id: string, ...children: TreeNode[]): TreeNode => ({ ...leaf(id), children });

/** A tree as text: "a(b c)". */
const draw = (nodes: readonly TreeNode<unknown>[]): string =>
  nodes.map(({ id, children }) => (children ? `${id}(${draw(children)})` : id)).join(" ");

/** So that a change to what was given throws. */
function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const each of Object.values(value)) freeze(each);
  }
  return value;
}

const places = (rows: readonly TreeRow<unknown>[]) =>
  rows.map((row) => `${row.id} ${row.level} ${row.position}/${row.setSize} ${row.parent}`);

describe("flattenTree", () => {
  const tree = freeze([branch("a", branch("b", leaf("c")), leaf("d")), leaf("e")]);

  it("lists what is open, each with its place", () => {
    expect(places(flattenTree(tree, { expanded: [] }))).toEqual(["a 1 1/2 null", "e 1 2/2 null"]);
    const rows = flattenTree(tree, { expanded: new Set(["a"]) });
    expect(places(rows)).toEqual(["a 1 1/2 null", "b 2 1/2 a", "d 2 2/2 a", "e 1 2/2 null"]);
    expect(rows.map((row) => row.isOpen)).toEqual([true, false, false, false]);
    expect(rows.map((row) => row.hasChildren)).toEqual([true, true, false, false]);
    expect(rows[1]?.node).toBe(tree[0]?.children?.[0]);
  });

  it("opens everything for true, and nothing under a closed parent", () => {
    expect(
      flattenTree(tree, { expanded: true })
        .map((row) => row.id)
        .join(""),
    ).toBe("abcde");
    expect(
      flattenTree(tree, { expanded: ["b"] })
        .map((row) => row.id)
        .join(""),
    ).toBe("ae");
  });

  it("takes an empty list for a leaf unless hasChildren says there is more", () => {
    const nodes = [branch("empty"), { ...leaf("lazy"), hasChildren: true }];
    const rows = flattenTree(nodes, { expanded: true });
    expect(rows.map((row) => [row.hasChildren, row.isOpen])).toEqual([
      [false, false],
      [true, true],
    ]);
  });

  it("reads nodes of another shape", () => {
    interface Unit {
      code: number;
      parts: Unit[];
    }
    const units: Unit[] = [{ code: 1, parts: [{ code: 2, parts: [] }] }];
    const rows = flattenTree(units, {
      expanded: ["1"],
      getId: (unit) => String(unit.code),
      getChildren: (unit) => unit.parts,
      hasChildren: (unit) => unit.code === 2,
    });
    expect(places(rows)).toEqual(["1 1 1/1 null", "2 2 1/1 1"]);
    expect(rows[1]?.hasChildren).toBe(true);
  });

  it("leaves out the second of two nodes with one id, counts without it, and warns once", () => {
    const twice = [branch("x", leaf("y")), leaf("y"), leaf("z")];
    const rows = flattenTree(twice, { expanded: true });
    expect(places(rows)).toEqual(["x 1 1/2 null", "y 2 1/1 x", "z 1 2/2 null"]);
    flattenTree(twice, { expanded: true });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"y"');
  });

  it("ends when a node holds itself", () => {
    const loop: { id: string; label: string; children: TreeNode[] } = {
      id: "loop",
      label: "",
      children: [],
    };
    loop.children.push(leaf("in-loop"), loop);
    expect(places(flattenTree([loop], { expanded: true }))).toEqual([
      "loop 1 1/1 null",
      "in-loop 2 1/1 loop",
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

interface Person {
  id: number;
  name: string;
  boss?: number | null;
}
const nest = (people: readonly Person[]) =>
  treeFromParents(
    people,
    (person) => person.id,
    (person) => person.boss,
    (person) => person.name,
  );

describe("treeFromParents", () => {
  it("nests rows in their order, also a child that comes before its parent", () => {
    const people = freeze([
      { id: 3, name: "Cy", boss: 2 },
      { id: 1, name: "Ada", boss: null },
      { id: 2, name: "Bo", boss: 1 },
      { id: 4, name: "Di", boss: 1 },
    ]);
    const tree = nest(people);
    expect(draw(tree)).toBe("1(2(3) 4)");
    expect(tree[0]).toMatchObject({ id: "1", label: "Ada" });
    expect(tree[0]?.data).toBe(people[1]);
    expect(tree[0]?.children?.[0]?.data.name).toBe("Bo");
  });

  it("uses the id for a label when none is given", () => {
    const [node] = treeFromParents(
      [{ key: "a" }],
      (row) => row.key,
      () => null,
    );
    expect(node?.label).toBe("a");
  });

  it("stands a row at the top when its parent is missing", () => {
    expect(
      draw(
        nest([
          { id: 1, name: "" },
          { id: 2, name: "", boss: 9 },
        ]),
      ),
    ).toBe("1 2");
    expect(warn).not.toHaveBeenCalled();
  });

  it("cuts a loop at the row met first, keeps what hangs on it, and warns", () => {
    const rows = [
      { id: 7, name: "", boss: 21 },
      { id: 20, name: "", boss: 21 },
      { id: 21, name: "", boss: 20 },
      { id: 30, name: "", boss: 30 },
    ];
    expect(draw(nest(rows))).toBe("20(21(7)) 30");
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("keeps the first of two rows with one id", () => {
    const tree = nest([
      { id: 50, name: "first" },
      { id: 50, name: "second" },
      { id: 51, name: "", boss: 50 },
    ]);
    expect(draw(tree)).toBe("50(51)");
    expect(tree[0]?.label).toBe("first");
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("says nothing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(draw(nest([{ id: 60, name: "", boss: 60 }]))).toBe("60");
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("treeFromPaths", () => {
  it("builds folders once, in the order they are met", () => {
    const tree = treeFromPaths(["src/app.tsx", "readme.md", "src/lib/date.ts", "src/app.tsx"]);
    expect(draw(tree)).toBe("src(src/app.tsx src/lib(src/lib/date.ts)) readme.md");
    expect(tree[0]?.children?.[1]).toMatchObject({ id: "src/lib", label: "lib" });
  });

  it("takes both slashes, a leading ./ and empty parts for the same", () => {
    const tree = treeFromPaths(["src\\lib\\a.ts", "./src//lib/b.ts", "/src/lib/c.ts", "", "./"]);
    expect(draw(tree)).toBe("src(src/lib(src/lib/a.ts src/lib/b.ts src/lib/c.ts))");
  });

  it("keeps an empty folder", () => {
    expect(draw(treeFromPaths(["docs/", "src/a"]))).toBe("docs() src(src/a)");
    expect(draw(treeFromPaths(["docs", "docs/"]))).toBe("docs()");
  });

  it("splits at another separator only, and takes names every object has", () => {
    expect(draw(treeFromPaths(["a.b/c", "a.d"], "."))).toBe("a(a.b/c a.d)");
    expect(draw(treeFromPaths(["__proto__/constructor"]))).toBe("__proto__(__proto__/constructor)");
  });
});

describe("moveNode", () => {
  const tree = freeze([branch("a", leaf("b"), leaf("c"), leaf("d")), branch("e", leaf("f"))]);

  it.each([
    ["b", "a", 1, "a(c b d) e(f)"],
    ["b", "a", 2, "a(c d b) e(f)"],
    ["d", "a", 0, "a(d b c) e(f)"],
    ["b", "e", 0, "a(c d) e(b f)"],
    ["b", "e", 99, "a(c d) e(f b)"],
    ["b", "f", 0, "a(c d) e(f(b))"],
    ["f", null, 1, "a(b c d) f e()"],
    ["f", null, Number.POSITIVE_INFINITY, "a(b c d) e() f"],
    ["a", "f", 0, "e(f(a(b c d)))"],
    ["e", null, -3, "e(f) a(b c d)"],
  ])("moves %s into %s at %s", (id, parent, index, result) => {
    expect(draw(moveNode(tree, id, parent, index))).toBe(result);
  });

  it.each([
    ["into itself", "a", "a", 0],
    ["below itself", "a", "b", 0],
    ["to where it is", "c", "a", 1],
    ["to the end, where it is", "d", "a", 99],
    ["when it isn't there", "x", "a", 0],
    ["into what isn't there", "b", "x", 0],
  ])("gives back the same tree %s", (_, id, parent, index) => {
    expect(moveNode(tree, id, parent, index)).toBe(tree);
  });

  it("keeps the branches it doesn't touch", () => {
    const wide = freeze([branch("a", leaf("b"), branch("c", leaf("d"))), branch("e", leaf("f"))]);
    const moved = moveNode(wide, "b", "a", 1);
    expect(moved[0]).not.toBe(wide[0]);
    expect(moved[0]?.children?.[0]).toBe(wide[0]?.children?.[1]);
    expect(moved[0]?.children?.[1]).toBe(wide[0]?.children?.[0]);
    expect(moved[1]).toBe(wide[1]);
  });

  it("keeps the type of nodes with fields of their own", () => {
    interface Task {
      id: string;
      hours: number;
      children?: Task[];
    }
    const tasks: Task[] = [
      { id: "a", hours: 1 },
      { id: "b", hours: 2 },
    ];
    const moved: Task[] = moveNode(tasks, "b", "a", 0);
    expect(moved[0]?.children?.[0]?.hours).toBe(2);
  });
});

it("isDescendant looks at every level, and not at the node itself", () => {
  const tree = [branch("a", branch("b", leaf("c"))), leaf("d")];
  expect(isDescendant(tree, "c", "a")).toBe(true);
  expect(isDescendant(tree, "a", "c")).toBe(false);
  expect(isDescendant(tree, "a", "a")).toBe(false);
  expect(isDescendant(tree, "d", "a")).toBe(false);
  expect(isDescendant(tree, "x", "a")).toBe(false);
  expect(isDescendant(tree, "c", "x")).toBe(false);
});

it("goes 20,000 levels deep", () => {
  const rows = Array.from({ length: 20_000 }, (_, at) => ({ id: at, name: "", boss: at - 1 }));
  const deep = nest(rows);
  const flat = flattenTree(deep, { expanded: true });
  expect(flat.at(-1)).toMatchObject({ id: "19999", level: 20_000, parent: "19998" });
  expect(isDescendant(deep, "19999", "0")).toBe(true);
  const moved = moveNode(deep, "19999", null, 0);
  expect(moved.map((node) => node.id)).toEqual(["19999", "0"]);
});
