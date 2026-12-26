import { describe, expect, test } from "vitest";
import { checkedLeaves, checkState, type OptionNode } from "./option-tree.js";
import {
  indexOf,
  nameOf,
  openTo,
  searchOptions,
  statesOf,
  withLoaded,
} from "./tree-select-options.js";

const world: OptionNode[] = [
  {
    value: "europe",
    label: "Europe",
    children: [
      {
        value: "norway",
        label: "Norway",
        children: [
          { value: "oslo", label: "Oslo" },
          { value: "bergen", label: "Bergen", disabled: true },
        ],
      },
      { value: "malta", label: "Malta" },
    ],
  },
  {
    value: "asia",
    label: "Asia",
    disabled: true,
    children: [{ value: "japan", label: "Japan" }],
  },
  { value: "moon", label: "Moon", hasChildren: true },
];
const index = indexOf(world);

describe("indexOf", () => {
  test("knows the way to every option, and what can't be chosen", () => {
    expect(index.rows.map(({ value }) => value)).toEqual([
      "europe",
      "norway",
      "oslo",
      "bergen",
      "malta",
      "asia",
      "japan",
      "moon",
    ]);
    expect(index.pathOf("bergen").map(({ label }) => label)).toEqual([
      "Europe",
      "Norway",
      "Bergen",
    ]);
    expect(index.pathOf("atlantis")).toEqual([]);
    expect([...index.off]).toEqual(["bergen", "asia", "japan"]);
    expect(index.at("oslo")?.node.label).toBe("Oslo");
  });
});

describe("statesOf", () => {
  test("says of all at once what checkState says of each", () => {
    for (const ticked of [[], ["oslo"], ["oslo", "malta"], ["bergen"], ["japan"], ["europe"]]) {
      const leaves = checkedLeaves(world, ticked);
      const states = statesOf(index, leaves);
      for (const { value, node } of index.rows) {
        expect(states.get(value), `${value} with ${ticked}`).toBe(checkState(node, leaves));
      }
    }
  });
});

describe("withLoaded", () => {
  const moon = { value: "moon", label: "Moon", hasChildren: true };

  test("puts what was loaded below its option, and leaves the rest as it is", () => {
    const loaded = new Map([
      ["moon", [{ value: "sea", label: "Sea of Rains", hasChildren: true }]],
      ["sea", [{ value: "crater", label: "Crater" }]],
    ]);
    const next = withLoaded(world, loaded);
    expect(next[0]).toBe(world[0]);
    expect(indexOf(next).pathOf("crater")).toHaveLength(3);
    expect(withLoaded(world, new Map())).toBe(world);
  });

  test("an empty branch is one no more", () => {
    expect(withLoaded([moon], new Map([["moon", []]]))[0]).toMatchObject({ hasChildren: false });
  });

  test("the owner's own children come first, and a folder in itself ends somewhere", () => {
    const own = { ...moon, children: [{ value: "own", label: "Own" }] };
    expect(withLoaded([own], new Map([["moon", []]]))).toEqual([own]);
    const next = withLoaded([moon], new Map([["moon", [moon]]]));
    expect(indexOf(next).rows).toHaveLength(1);
  });
});

describe("openTo", () => {
  test("opens so many levels, or all that are here", () => {
    expect(openTo(index, 0)).toEqual([]);
    expect(openTo(index, 1)).toEqual(["europe", "asia"]);
    expect(openTo(index, "all")).toEqual(["europe", "norway", "asia"]);
    expect(openTo(index, ["moon"])).toEqual(["moon"]);
  });
});

describe("searchOptions", () => {
  test("shows the matches, the way to them and what is below them", () => {
    const found = searchOptions(world, "nor", 10);
    expect([...found.visible]).toEqual(["europe", "norway", "oslo", "bergen"]);
    expect([...found.expanded]).toEqual(["europe"]);
    expect([...found.matches]).toEqual(["norway"]);
    expect(found.count).toBe(1);
  });

  test("draws only so many, and counts them all", () => {
    const many = Array.from({ length: 50 }, (_, at) => ({ value: `${at}`, label: `Room ${at}` }));
    const found = searchOptions([{ value: "house", label: "House", children: many }], "room", 5);
    expect(found.count).toBe(50);
    expect([...found.visible]).toEqual(["house", "0", "1", "2", "3", "4"]);
  });
});

test("nameOf takes the tree's name, then a known one, then the value", () => {
  const known = [{ value: "mars", label: "Mars" }];
  expect(nameOf("oslo", index, known)).toBe("Oslo");
  expect(nameOf("mars", index, known)).toBe("Mars");
  expect(nameOf("pluto", index, known)).toBe("pluto");
});
