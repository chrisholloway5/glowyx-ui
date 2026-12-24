import { describe, expect, it } from "vitest";
import { type BlockFamily, blockKinds, familiesOf } from "../content/families";
import {
  chosenKind,
  countKinds,
  firstKinds,
  fits,
  inGalleryOrder,
  inTurn,
  nameRow,
  recount,
  rowOf,
} from "./block-rows";
import { findPieces } from "./find-pieces";

const of = (id: string, family?: BlockFamily) => ({ id, ...(family && { family }) });

describe("the gallery's order", () => {
  it("knows every kind", () => {
    expect([...firstKinds].sort()).toEqual([...blockKinds].sort());
  });

  it("takes one of each list in turn, until all are used up", () => {
    expect(inTurn([["a", "b", "c"], [], ["1", "2"]])).toEqual(["a", "1", "b", "2", "c"]);
    expect(inTurn([])).toEqual([]);
  });

  it("shows each kind before a second of any, and loses none", () => {
    const [plans, others] = familiesOf("pricing");
    const [heroes] = familiesOf("heroes");
    if (!plans || !others || !heroes) throw new Error("a kind has lost its families");
    const all = [
      of("plans-1", plans),
      of("plans-2", plans),
      of("old"),
      of("other", others),
      of("hero", heroes),
    ];
    expect(inGalleryOrder(all).map(({ id }) => id)).toEqual([
      "hero",
      "plans-1",
      "old",
      "other",
      "plans-2",
    ]);
  });
});

describe("what is chosen", () => {
  const plans = { family: "pricing-plans", trades: ["fitness"] } as const;

  it("takes a kind, one of its families, a trade, or both", () => {
    expect(fits(plans, {})).toBe(true);
    expect(fits(plans, { kind: "pricing" })).toBe(true);
    expect(fits(plans, { kind: "pricing-plans" })).toBe(true);
    expect(fits(plans, { kind: "heroes" })).toBe(false);
    expect(fits(plans, { kind: "pricing", trade: "fitness" })).toBe(true);
    expect(fits(plans, { kind: "pricing", trade: "travel" })).toBe(false);
    expect(fits({}, { kind: "pricing" })).toBe(false);
  });

  it("finds the kind of an address, and none for a word that isn't one", () => {
    expect(chosenKind("pricing")).toBe("pricing");
    expect(chosenKind("pricing-plans")).toBe("pricing");
    expect(chosenKind("prices")).toBeUndefined();
    expect(chosenKind(undefined)).toBeUndefined();
  });

  it("counts kinds and families, and leaves out those with none", () => {
    expect(countKinds([plans, plans, {}])).toEqual([["pricing", 2, [["pricing-plans", 2]]]]);
  });
});

it("a row says what the search needs, and only the pictures there are", () => {
  const row = rowOf(
    {
      kind: "block",
      id: "plans-1",
      title: "Three plans",
      description: "Side by side.",
      category: "website-templates",
      keywords: ["tiers"],
      family: "pricing-plans",
      makeItYours: [{ text: "" }],
      accessibility: "",
    },
    [1280, null, 360],
  );
  expect(row.pictures).toEqual([1280, 360]);
  expect(row).not.toHaveProperty("trades");
  for (const words of ["three", "tiers", "pricing"])
    expect(findPieces([nameRow(row)], words), words).toHaveLength(1);
  expect(findPieces([nameRow(row)], "calendar")).toHaveLength(0);
});

it("counts other rows under the same kinds and families", () => {
  const counts = countKinds([
    { family: "pricing-plans" },
    { family: "pricing-plans" },
    { family: "dashboards-growth" },
  ]);
  expect(recount(counts, [{ family: "pricing-plans" }])).toEqual([
    ["pricing", 1, [["pricing-plans", 1]]],
    ["dashboards", 0, [["dashboards-growth", 0]]],
  ]);
});
