import { describe, expect, it } from "vitest";
import { items } from "../lists/items.ts";
import {
  areaOf,
  blockFamilies,
  blockKinds,
  familiesOf,
  familyTitle,
  isFamily,
  kindOf,
  kindTitle,
  templateWords,
  trades,
  tradesOf,
  tradeTitle,
} from "./families.ts";

describe("the table of families", () => {
  it("has no kind with the id of a family: the gallery's address takes both", () => {
    expect(blockKinds.filter(isFamily)).toEqual([]);
  });

  it("has no title twice, and none that is only its id", () => {
    const titles = [...blockKinds.map(kindTitle), ...blockFamilies.map(familyTitle)];
    // The kind "Pricing" has "Pricing plans"; a family with its kind's very title would say nothing.
    expect(titles.filter((title, index) => titles.indexOf(title) !== index)).toEqual([]);
    expect(blockFamilies.filter((id) => id.includes("-") && familyTitle(id) === id)).toEqual([]);
    expect(new Set(trades.map(tradeTitle)).size).toBe(trades.length);
  });

  it("keeps the kinds of an area together", () => {
    const areas = blockKinds.map(areaOf);
    expect(areas.filter((area, index) => area !== areas[index - 1])).toEqual([
      "Websites",
      "Shops",
      "Apps",
    ]);
  });

  it("puts each family into one kind", () => {
    expect(blockKinds.flatMap(familiesOf)).toEqual(blockFamilies);
    expect(kindOf("pricing-plans")).toBe("pricing");
  });
});

it("takes a template's own trades before its family's", () => {
  expect(tradesOf({ family: "cart" })).toEqual(["retail"]);
  expect(tradesOf({ family: "cart", trades: ["food"] })).toEqual(["food"]);
  expect(tradesOf({ family: "cart", trades: [] })).toEqual([]);
  expect(tradesOf({})).toEqual([]);
});

it("finds a template by its keywords, its family, its kind and its trades", () => {
  expect(templateWords({ keywords: ["menu"], family: "landing-local", trades: ["salon"] })).toEqual(
    ["menu", "Local businesses", "Landing pages", "Hair and beauty"],
  );
  for (const item of items)
    if (item.kind === "block")
      expect(templateWords(item)).toEqual(expect.arrayContaining([...item.keywords]));
});
