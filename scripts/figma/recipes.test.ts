import { describe, expect, it } from "vitest";
import type { DrawnItem } from "../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import { combinations } from "../../apps/docs/src/content/variants.ts";
import { loadItems } from "../items/load.ts";
import { MOST, named, ordered, recipeFor, thinned } from "./recipes.ts";

const combine = (axes: Readonly<Record<string, readonly string[]>>) =>
  Object.entries(axes).reduce<Record<string, string>[]>(
    (made, [axis, values]) =>
      made.flatMap((one) => values.map((value) => ({ ...one, [axis]: value }))),
    [{}],
  );

describe("the order of the variants", () => {
  it("begins with what is there when nothing is set, for that is what a designer gets", () => {
    const all = combine({ size: ["sm", "md", "lg"], look: ["plain", "soft"] });
    const [first, second, third] = ordered(
      all.map((values) => ({ values })),
      { size: "md", look: "soft" },
    );
    expect(first?.values).toEqual({ size: "md", look: "soft" });
    expect(second?.values).toEqual({ size: "md", look: "plain" });
    expect(third?.values).toEqual({ size: "sm", look: "soft" });
  });
});

describe("a set that would be too large", () => {
  const axes = { size: ["sm", "md"], tone: ["grey", "red", "green"], look: ["plain", "soft"] };
  const first = { size: "md", tone: "grey", look: "plain" };

  it("stays whole while there is room", () => {
    const all = combine(axes);
    expect(thinned(all, first, 12)).toEqual({ kept: new Set(all), alone: [] });
  });

  it("shows the longest property by itself, and the others with one another", () => {
    const { kept, alone } = thinned(combine(axes), first, 8);
    expect(alone).toEqual(["tone"]);
    const shown = [...kept];
    expect(shown.filter(({ tone }) => tone === "grey")).toHaveLength(4);
    expect(shown.filter(({ tone }) => tone !== "grey")).toEqual([
      { size: "md", tone: "red", look: "plain" },
      { size: "md", tone: "green", look: "plain" },
    ]);
  });

  it("keeps a value that never comes with the usual ones", () => {
    const all = combine(axes).filter(({ tone, size }) => tone !== "red" || size === "sm");
    const { kept } = thinned(all, first, 8);
    expect([...kept].some(({ tone }) => tone === "red")).toBe(true);
  });

  it("goes by what each of them weighs, where they aren't alike", () => {
    const all = combine(axes);
    const weigh = ({ size }: Record<string, string>) => (size === "sm" ? 1 : 3);
    expect(thinned(all, first, 24, weigh).alone).toEqual([]);
    expect(thinned(all, first, 23, weigh).alone).toEqual(["tone"]);
  });
});

const items = (await loadItems()).filter((item): item is DrawnItem => isDrawn(item));

/** What opens over the page is there by its examples, whatever its props. */
const shownByExample = (item: DrawnItem) =>
  recipeFor(item).takes[0]?.pages.every(({ show }) => show !== "variants") ?? false;

describe("every component of the library", () => {
  it("is called in the lists as the library calls it, and has the example that shows its part", () => {
    for (const { id, show } of named) {
      const item = items.find((one) => one.id === id);
      expect(item, id).toBeDefined();
      if (show) expect(item?.examples, id).toContain(show);
    }
  });

  it("fits into its sets", () => {
    for (const item of items)
      for (const { id, pages } of recipeFor(item).takes) {
        const count = pages.flatMap(({ values }) => values.filter(Boolean)).length;
        expect(count, id).toBeGreaterThan(0);
        expect(count, id).toBeLessThanOrEqual(MOST);
      }
  });

  it("shows each value of each of its properties", () => {
    for (const item of items) {
      if (!item.variants || shownByExample(item)) continue;
      const [take] = recipeFor(item).takes;
      const shown = take?.pages.flatMap(({ values }) => values.filter((one) => one !== null)) ?? [];
      for (const combination of combinations(item.variants))
        for (const [axis, value] of Object.entries(combination))
          expect(
            shown.some((one) => one[axis] === String(value)),
            `${item.id}: ${axis} ${value}`,
          ).toBe(true);
    }
  });
});
