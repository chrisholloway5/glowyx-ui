import { describe, expect, it } from "vitest";
import type { TreeNode } from "./tree-data.js";
import { searchTreeView } from "./tree-view-search.js";

const shop: TreeNode[] = [
  {
    id: "kitchen",
    label: "Kitchen",
    children: [
      {
        id: "pans",
        label: "Pans",
        children: [
          { id: "crepe", label: "Crêpe pans" },
          { id: "wok", label: "Woks" },
        ],
      },
      { id: "knives", label: "Knives" },
    ],
  },
  { id: "garden", label: "Garden", children: [{ id: "hose", label: "Hoses" }] },
];

/** The ids that are left, as a list with a dash for each level. */
function left(nodes: readonly TreeNode[], query: string): string[] {
  const { nodes: top, children } = searchTreeView(nodes, query);
  const lines: string[] = [];
  const walk = (list: readonly TreeNode[], depth: number) => {
    for (const node of list) {
      lines.push("-".repeat(depth) + node.id);
      walk(children.get(node.id) ?? node.children ?? [], depth + 1);
    }
  };
  walk(top, 0);
  return lines;
}

describe("searchTreeView", () => {
  it("keeps a match with all that it stands in, and says what has to be open", () => {
    expect(left(shop, "wok")).toEqual(["kitchen", "-pans", "--wok"]);
    const { expanded, count } = searchTreeView(shop, "wok");
    expect(expanded).toEqual(["kitchen", "pans"]);
    expect(count).toBe(1);
  });

  it("keeps all that is in a branch that matches, which can stay closed", () => {
    expect(left(shop, "garden")).toEqual(["garden", "-hose"]);
    expect(searchTreeView(shop, "garden").expanded).toEqual([]);
  });

  it("opens a branch that matches for a match in it", () => {
    expect(left(shop, "pans")).toEqual(["kitchen", "-pans", "--crepe", "--wok"]);
    const { expanded, count } = searchTreeView(shop, "pans");
    expect(expanded).toEqual(["kitchen", "pans"]);
    expect(count).toBe(2);
  });

  it("minds neither accents nor capitals, and takes the words as one phrase", () => {
    expect(left(shop, "CREPE P")).toEqual(["kitchen", "-pans", "--crepe"]);
    expect(left(shop, "pans crepe")).toEqual([]);
  });

  it("is empty without a match, and without nodes", () => {
    expect(searchTreeView(shop, "boat")).toMatchObject({ nodes: [], expanded: [], count: 0 });
    expect(searchTreeView([], "boat")).toMatchObject({ nodes: [], count: 0 });
  });

  it("reads nodes of any shape", () => {
    interface Place {
      key: number;
      name: string;
      parts: Place[];
    }
    const places: Place[] = [
      { key: 1, name: "North", parts: [{ key: 2, name: "Alder Hill", parts: [] }] },
      { key: 3, name: "South", parts: [] },
    ];
    const { nodes, expanded } = searchTreeView(places, "hill", {
      getId: (place) => String(place.key),
      getChildren: (place) => place.parts,
      getLabel: (place) => place.name,
    });
    expect(nodes.map((place) => place.name)).toEqual(["North"]);
    expect(expanded).toEqual(["1"]);
  });

  it("goes through a chain of 5,000 levels", () => {
    let deep: TreeNode = { id: "end", label: "The end" };
    for (let level = 0; level < 5000; level += 1) {
      deep = { id: `level-${level}`, label: "Box", children: [deep] };
    }
    expect(searchTreeView([deep], "the end").expanded).toHaveLength(5000);
  });
});
