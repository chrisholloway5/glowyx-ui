import { expect, it } from "vitest";
import type { BlockItem } from "../../content/item";
import { blockUsage, othersLike } from "./block-page";

const item = (id: string, family?: BlockItem["family"]): BlockItem => ({
  kind: "block",
  id,
  title: id,
  description: "",
  category: "website-templates",
  keywords: [],
  ...(family && { family }),
  makeItYours: [{ text: "" }],
  accessibility: "",
});

it("names a template's component after its files", () => {
  expect(blockUsage("pricing-3-plans")).toContain(
    'import { Pricing3Plans } from "@/components/pricing-3-plans/pricing-3-plans";',
  );
});

it("shows three others: the next of its family, then of its kind", () => {
  const all = [
    item("a", "pricing-plans"),
    item("other", "pricing-calculators"),
    item("b", "pricing-plans"),
    item("hero", "heroes-plain"),
    item("c", "pricing-plans"),
    item("old"),
  ];
  const like = (at: number) => othersLike(all[at] as BlockItem, all).map(({ id }) => id);
  expect(like(0)).toEqual(["b", "c", "other"]);
  expect(like(2)).toEqual(["c", "a", "other"]);
  expect(like(3)).toEqual([]);
  expect(like(5)).toEqual([]);
});
