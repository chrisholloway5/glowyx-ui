import { describe, expect, it } from "vitest";
import { type DrillOptions, drillTree } from "./drill-bar-chart-tree.js";
import type { HierarchyNode } from "./hierarchy-data.js";

const world: HierarchyNode = {
  name: "World",
  children: [
    {
      name: "Asia",
      children: [
        { name: "Japan", value: 5 },
        { name: "India", value: 9 },
      ],
    },
    { name: "Europe", children: [{ name: "France", value: 30 }] },
    { name: "Africa" },
  ],
};
const tree = (data: HierarchyNode, options: Partial<DrillOptions> = {}) =>
  drillTree(data, {
    sort: "value",
    maxBars: 12,
    otherLabel: "Other",
    loaded: new Map(),
    ...options,
  });
const names = (data: HierarchyNode, options?: Partial<DrillOptions>, id = "/") =>
  tree(data, options)
    .find((record) => record.id === id)
    ?.children.map(({ name, node }) => `${name} ${node.sum}`);

describe("drillTree", () => {
  it("sums branches from below, and sorts each level by it", () => {
    expect(names(world)).toEqual(["Europe 30", "Asia 14", "Africa null"]);
    expect(names(world, {}, "/Asia")).toEqual(["India 9", "Japan 5"]);
    expect(tree(world)[0]?.node.sum).toBe(44);
  });

  it("keeps the order of the data when asked to", () => {
    expect(names(world, { sort: "none" })).toEqual(["Asia 14", "Europe 30", "Africa null"]);
  });

  it("counts losses as such", () => {
    const data = {
      name: "",
      children: [
        { name: "Loss", value: -8 },
        {
          name: "Mixed",
          children: [
            { name: "a", value: 5 },
            { name: "b", value: -7 },
          ],
        },
        { name: "Gain", value: 3 },
      ],
    };
    expect(names(data)).toEqual(["Gain 3", "Mixed -2", "Loss -8"]);
  });

  it("takes a branch's own value where that is larger than its parts", () => {
    const data = {
      name: "",
      children: [{ name: "a", value: 10, children: [{ name: "b", value: 4 }] }],
    };
    expect(names(data)).toEqual(["a 10"]);
    // 0.1 + 0.2 isn't 0.3, and no rest either.
    const noise = {
      name: "",
      value: 0.3,
      children: [
        { name: "b", value: 0.1 },
        { name: "c", value: 0.2 },
      ],
    };
    expect(tree(noise)[0]?.node.sum).toBeCloseTo(0.3);
  });

  it("puts the smallest together, which open in their turn", () => {
    const data = {
      name: "",
      children: [1, 9, -7, 5, 3, 2, 8].map((value) => ({ name: `n${value}`, value })),
    };
    expect(names(data, { maxBars: 3 })).toEqual(["n9 9", "n8 8", "Other 4"]);
    const records = tree(data, { maxBars: 3 });
    const other = records.find(({ id }) => id === "///rest");
    expect(other?.node.rest).toBe(true);
    expect(other?.children.map(({ name }) => name)).toEqual(["n5", "n-7", "Other"]);
    expect(records.filter(({ name }) => /^n/.test(name))).toHaveLength(7);
    // In the order of the data the larger ones stay where they are.
    expect(names(data, { maxBars: 3, sort: "none" })).toEqual(["n9 9", "n8 8", "Other 4"]);
    expect(names(data, { maxBars: null })).toHaveLength(7);
  });

  it("marks a branch that has to be loaded, and hangs in what came", () => {
    const hasChildren = ({ name }: HierarchyNode) => name === "Africa" || name === "Egypt";
    const africa = (options: Partial<DrillOptions>) =>
      tree(world, { hasChildren, ...options }).find(({ name }) => name === "Africa");
    expect(africa({})?.node.waits).toBe(true);
    // Somebody has to be able to open it, for which it needs a child.
    expect(africa({})?.children).toHaveLength(1);

    const loaded = new Map<string, readonly HierarchyNode[]>([
      ["/Africa", [{ name: "Egypt" }, { name: "Chad", value: 2 }]],
    ]);
    expect(africa({ loaded })?.node).toMatchObject({ waits: false, sum: 2 });
    expect(africa({ loaded })?.children.map(({ name, node }) => [name, node.waits])).toEqual([
      ["Chad", false],
      ["Egypt", true],
    ]);
    // The children of what was loaded come in, too.
    loaded.set("/Africa/Egypt", [{ name: "Cairo", value: 7 }]);
    expect(africa({ loaded })?.node.sum).toBe(9);
  });

  it("has nothing below a branch that came back empty", () => {
    const loaded = new Map([["/Africa", []]]);
    const records = tree(world, { hasChildren: ({ name }) => name === "Africa", loaded });
    expect(records.find(({ name }) => name === "Africa")).toMatchObject({ children: [] });
  });

  it("holds the node that was given", () => {
    expect(tree(world).find(({ name }) => name === "France")?.node.given).toBe(
      world.children?.[1]?.children?.[0],
    );
  });

  it("goes through ten thousand levels", () => {
    let deep: HierarchyNode = { name: "leaf", value: 1 };
    for (let i = 0; i < 10_000; i++) deep = { name: "n", children: [deep] };
    expect(tree(deep)[0]?.node.sum).toBe(1);
  });
});
