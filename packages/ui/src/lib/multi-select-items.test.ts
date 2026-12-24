import { describe, expect, it } from "vitest";
import { arrangeItems, ExtraItem, extraOf, flatItems, itemLabel } from "./multi-select-items.js";

const fruit = ["Apple", "Pear", "Plum"];
const groups = [
  { label: "Fruit", items: fruit },
  { label: "Vegetables", items: ["Leek", "Pea"] },
];

describe("arrangeItems", () => {
  it("leaves out what doesn't fit and puts others in front, in their own order", () => {
    expect(arrangeItems(fruit, { comesFirst: (item) => item !== "Apple" })).toEqual([
      "Pear",
      "Plum",
      "Apple",
    ]);
    expect(arrangeItems(fruit, { fits: (item) => item !== "Pear" })).toEqual(["Apple", "Plum"]);
  });

  it("works in each group, and drops an empty one", () => {
    const startsWithPe = (item: unknown) => String(item).startsWith("Pe");
    expect(arrangeItems(groups, { comesFirst: startsWithPe })).toEqual([
      { label: "Fruit", items: ["Pear", "Apple", "Plum"] },
      { label: "Vegetables", items: ["Pea", "Leek"] },
    ]);
    expect(arrangeItems(groups, { fits: (item) => item === "Leek" })).toEqual([
      { label: "Vegetables", items: ["Leek"] },
    ]);
  });

  it("moves a whole group to the front when asked", () => {
    const [first] = arrangeItems(groups, {
      comesFirst: (item) => item === "Pea",
      movesGroups: true,
    });
    expect(first).toEqual({ label: "Vegetables", items: ["Pea", "Leek"] });
  });
});

it("knows its own rows, alone and in a group", () => {
  const all = new ExtraItem("all");
  expect(extraOf(all)).toBe(all);
  expect(extraOf({ items: [all] })).toBe(all);
  expect(extraOf("Apple")).toBeUndefined();
  expect(extraOf(groups[0])).toBeUndefined();
  expect(extraOf(null)).toBeUndefined();
});

it("lists the options of all groups", () => {
  expect(flatItems(groups)).toEqual(["Apple", "Pear", "Plum", "Leek", "Pea"]);
  expect(flatItems(fruit)).toBe(fruit);
});

it("finds the text for an item", () => {
  expect(itemLabel({ value: "de", label: "Germany" })).toBe("Germany");
  expect(itemLabel({ value: "de" })).toBe("de");
  expect(itemLabel(7)).toBe("7");
  expect(itemLabel(null)).toBe("");
  expect(itemLabel({ name: "Ada" }, (item: { name: string }) => item.name)).toBe("Ada");
});
