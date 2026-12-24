import { describe, expect, it } from "vitest";
import {
  checkedLeaves,
  checkedValues,
  checkState,
  findPath,
  flattenOptions,
  leavesOf,
  type OptionNode,
  searchTree,
  toggleNode,
} from "./option-tree.js";

const leaf = (value: string, label = value): OptionNode => ({ value, label });
const off = (node: OptionNode): OptionNode => ({ ...node, disabled: true });
const branch = (value: string, ...children: OptionNode[]): OptionNode => ({
  ...leaf(value),
  children,
});

const france = branch("France", leaf("Paris"), leaf("Lyon"), leaf("Orléans"));
const germany = branch("Germany", leaf("Munich", "München"), off(leaf("Bonn")));
const europe = branch("Europe", france, germany);
const tree = [europe, branch("Asia", leaf("Osaka"), leaf("Seoul"))];

const list = (values: Iterable<string>) => [...values].join(" ");
const toggle = (checked: string[], value: string, options = tree) =>
  list(toggleNode(options, new Set(checked), value));

describe("flattenOptions", () => {
  it("lists what is open, each with its value, level and place", () => {
    const rows = flattenOptions(tree, { expanded: ["Europe", "Germany"] });
    expect(
      rows.map((row) => `${row.value} ${row.level} ${row.position}/${row.setSize} ${row.parent}`),
    ).toEqual([
      "Europe 1 1/2 null",
      "France 2 1/2 Europe",
      "Germany 2 2/2 Europe",
      "Munich 3 1/2 Germany",
      "Bonn 3 2/2 Germany",
      "Asia 1 2/2 null",
    ]);
    expect(rows[1]?.node).toBe(france);
    expect(rows.map((row) => row.isOpen)).toEqual([true, false, true, false, false, false]);
  });

  it("takes values that are no text, and tells 1 from '1'", () => {
    const one = { id: 1 };
    const mixed: OptionNode<unknown>[] = [
      { value: 1, label: "Number", children: [{ value: one, label: "Object" }] },
      { value: "1", label: "Text", children: [{ value: { id: 1 }, label: "Another object" }] },
    ];
    const rows = flattenOptions(mixed, { expanded: [1] });
    expect(rows.map((row) => row.value)).toEqual([1, one, "1"]);
    expect(rows[1]?.parent).toBe(1);
    expect(flattenOptions(mixed, { expanded: true })).toHaveLength(4);
  });
});

describe("findPath", () => {
  it("gives the options from the top, and null for a value that isn't there", () => {
    expect(findPath(tree, "Bonn")?.map((node) => node.value)).toEqual([
      "Europe",
      "Germany",
      "Bonn",
    ]);
    expect(findPath(tree, "Asia")).toEqual([tree[1]]);
    expect(findPath(tree, "Atlantis")).toBeNull();
  });
});

describe("leavesOf", () => {
  it("gives the ends of all branches, and an option without children itself", () => {
    expect(list(leavesOf(europe).map((node) => node.value))).toBe("Paris Lyon Orléans Munich Bonn");
    expect(leavesOf(leaf("Paris"))).toEqual([leaf("Paris")]);
    const unloaded = { ...leaf("Africa"), hasChildren: true };
    expect(leavesOf(unloaded)).toEqual([unloaded]);
  });
});

describe("checkState", () => {
  it("is mixed, full or empty for a parent", () => {
    expect(checkState(europe, new Set(["Paris"]))).toBe("mixed");
    expect(checkState(france, new Set(["Paris", "Lyon", "Orléans"]))).toBe(true);
    expect(checkState(france, new Set(["Osaka"]))).toBe(false);
    expect(checkState(leaf("Paris"), new Set(["Paris"]))).toBe(true);
  });

  it("is full when all are ticked that people can tick", () => {
    expect(checkState(germany, new Set(["Munich"]))).toBe(true);
    expect(checkState(germany, new Set(["Bonn"]))).toBe("mixed");
  });

  it("counts the disabled ones when there are no others", () => {
    const closed = off(branch("Closed", leaf("a"), leaf("b")));
    expect(checkState(closed, new Set(["a"]))).toBe("mixed");
    expect(checkState(closed, new Set(["a", "b"]))).toBe(true);
    expect(checkState(closed, new Set())).toBe(false);
  });
});

describe("toggleNode", () => {
  it("ticks a leaf and takes it back", () => {
    expect(toggle([], "Paris")).toBe("Paris");
    expect(toggle(["Lyon", "Paris"], "Paris")).toBe("Lyon");
  });

  it("ticks everything below a mixed parent, and nothing on the next press", () => {
    expect(toggle(["Lyon"], "France")).toBe("Lyon Paris Orléans");
    expect(toggle(["Lyon", "Paris", "Orléans"], "France")).toBe("");
  });

  it("leaves a disabled leaf as it is, ticked or not", () => {
    expect(toggle([], "Germany")).toBe("Munich");
    expect(toggle(["Bonn"], "Germany")).toBe("Bonn Munich");
    expect(toggle(["Bonn", "Munich"], "Germany")).toBe("Bonn");
  });

  it("changes nothing for a disabled option, one below it, or one that isn't there", () => {
    const options = [off(branch("Closed", leaf("a"))), branch("Full", off(leaf("b")))];
    const checked = new Set(["x"]);
    for (const value of ["Closed", "a", "b", "Full", "nowhere"]) {
      expect(toggleNode(options, checked, value)).toBe(checked);
    }
  });

  it("keeps values that aren't in the tree, and doesn't change the set it was given", () => {
    const checked = new Set(["Nairobi", "Osaka", "Seoul"]);
    expect(list(toggleNode(tree, checked, "Asia"))).toBe("Nairobi");
    expect(checked.size).toBe(3);
  });

  it("ticks a branch that hasn't loaded by its own value, which becomes its leaves once it has", () => {
    const unloaded = [{ ...leaf("Africa"), hasChildren: true }];
    const checked = toggleNode(unloaded, new Set(), "Africa");
    expect(list(checked)).toBe("Africa");
    const loaded = [branch("Africa", leaf("Nairobi"), leaf("Accra"))];
    expect(list(checkedLeaves(loaded, checked))).toBe("Nairobi Accra");
  });
});

describe("checkedLeaves and checkedValues", () => {
  it("put leaves in the place of parents, and keep what isn't in the tree", () => {
    expect(list(checkedLeaves(tree, ["Nairobi", "France", "Paris", "Osaka"]))).toBe(
      "Nairobi Paris Osaka Lyon Orléans",
    );
    expect(list(checkedLeaves(tree, ["Europe", "France"]))).toBe("Paris Lyon Orléans Munich Bonn");
  });

  const checked = new Set(["Nairobi", "Osaka", "Orléans", "Lyon", "Paris", "Munich"]);
  it.each([
    ["leaves", "Paris Lyon Orléans Munich Osaka Nairobi"],
    ["top", "France Munich Osaka Nairobi"],
    ["all", "France Paris Lyon Orléans Munich Osaka Nairobi"],
  ] as const)("hand out %s, in the order of the tree", (returns, expected) => {
    const values = checkedValues(tree, checked, returns);
    expect(list(values)).toBe(expected);
    // Bonn is disabled and not ticked, so Germany isn't named: it would tick Bonn on the way back.
    expect(checkedLeaves(tree, values)).toEqual(checked);
  });

  it("name only the highest whole branch", () => {
    const all = checkedLeaves(tree, ["Europe"]);
    expect(checkedValues(tree, all, "top")).toEqual(["Europe"]);
    // A child that comes later isn't ticked, so the branch is no longer whole.
    const grown = [branch("Europe", france, germany, leaf("Malta"))];
    expect(checkState(grown[0] as OptionNode, all)).toBe("mixed");
    expect(checkedValues(grown, all, "top")).toEqual(["France", "Germany"]);
  });
});

describe("searchTree", () => {
  const found = (query: string, locale?: string) =>
    searchTree(tree, query, locale).matches.map(({ path }) =>
      path.map((node) => node.value).join("/"),
    );

  it("ignores accents and case, and gives the way to each match", () => {
    expect(found("munchen")).toEqual(["Europe/Germany/Munich"]);
    expect(found("ORLEANS")).toEqual(["Europe/France/Orléans"]);
    expect(found("nowhere")).toEqual([]);
  });

  it("finds words of the way too, in any order, but not everything below a parent", () => {
    expect(found("paris france")).toEqual(["Europe/France/Paris"]);
    expect(found("france")).toEqual(["Europe/France"]);
    expect(found("asia paris")).toEqual([]);
  });

  it("shows a match with what is above and below it, and opens the way to it", () => {
    const { visible, expanded } = searchTree(tree, "france");
    expect(list(visible)).toBe("France Europe Paris Lyon Orléans");
    expect(list(expanded)).toBe("Europe");
    const rows = flattenOptions(tree, { visible, expanded });
    expect(rows.map((row) => `${row.value} ${row.position}/${row.setSize}`)).toEqual([
      "Europe 1/1",
      "France 1/1",
    ]);
  });

  it("leaves the options whole, so that a box counts what is hidden", () => {
    const { visible, expanded } = searchTree(tree, "paris");
    const rows = flattenOptions(tree, { visible, expanded });
    expect(rows.map((row) => row.value)).toEqual(["Europe", "France", "Paris"]);
    expect(checkState(rows[1]?.node as OptionNode, new Set(["Paris"]))).toBe("mixed");
  });

  it("shows everything for an empty query", () => {
    const { matches, visible, expanded } = searchTree(tree, "  ");
    expect([matches.length, visible.size, expanded.size]).toEqual([0, 11, 0]);
  });

  it("knows the letters of a language", () => {
    const turkish = [leaf("izmir", "İzmir"), leaf("isparta", "Isparta")];
    expect(searchTree(turkish, "ı", "tr").matches.map(({ node }) => node.value)).toContain(
      "isparta",
    );
  });
});

describe("a tree that is out of the ordinary", () => {
  it("may be 20,000 levels deep", () => {
    let deep = leaf("end");
    for (let level = 20_000; level > 0; level -= 1) deep = branch(`${level}`, deep);
    expect(findPath([deep], "end")).toHaveLength(20_001);
    expect(checkState(deep, new Set(["end"]))).toBe(true);
    expect(checkedValues([deep], new Set(["end"]), "top")).toEqual(["1"]);
  });

  it("may hold itself without an end", () => {
    const children: OptionNode[] = [leaf("a")];
    const loop: OptionNode = { ...leaf("loop"), children };
    children.push(loop);
    expect(list(leavesOf(loop).map((node) => node.value))).toBe("a");
  });

  it("may be empty", () => {
    expect(flattenOptions([], { expanded: true })).toEqual([]);
    expect(checkedValues([], new Set(["a"]), "top")).toEqual(["a"]);
    expect(searchTree([], "a").matches).toEqual([]);
  });
});
