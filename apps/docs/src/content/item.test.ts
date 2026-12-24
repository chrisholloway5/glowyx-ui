import { describe, expect, it } from "vitest";
import type { Item, Variants } from "./item.ts";
import aurora from "./items/aurora.ts";
import button from "./items/button.ts";
import lineChart from "./items/line-chart.ts";
import { categories, inOrder, itemHref, kinds } from "./kinds.ts";
import { combinationName, combinations, countLooks, variantProblems } from "./variants.ts";

/** What must not compile. Never called: the typecheck reads it, and fails where an error is missing. */
export function mistakes() {
  const lib = { kind: "lib", id: "x", title: "X", description: "X." } as const;
  ({ ...lib }) satisfies Item;
  // @ts-expect-error a field nobody knows
  ({ kind: "lib", id: "x", title: "X", description: "X.", summary: "X" }) as const satisfies Item;
  // @ts-expect-error no description
  ({ kind: "lib", id: "x", title: "X" }) as const satisfies Item;
  // @ts-expect-error a chart is in no other category
  ({ ...lineChart, category: "forms" }) as const satisfies Item;
  // @ts-expect-error an effect says what moves
  ({ ...aurora, motion: undefined }) as const satisfies Item;
  // @ts-expect-error a component says what its variants are, if only that it has none
  ({ ...button, variants: undefined }) as const satisfies Item;
  // @ts-expect-error glowyx-ui exports no Buton
  ({ ...button, imports: ["Buton"] }) as const satisfies Item;
  // @ts-expect-error a page has an example
  ({ ...button, examples: [] }) as const satisfies Item;
  // @ts-expect-error an axis with one value is none
  ({ axes: { size: ["sm"] } }) as const satisfies Variants;
}

describe("variants", () => {
  const variants = {
    axes: { variant: ["solid", "link"], size: ["sm", "icon"], loading: [false, true] },
    except: [{ when: { variant: ["link"], size: ["icon"] }, why: "A link is words." }],
  } as const satisfies Variants;

  it("are every combination but those that make no sense, the last axis first", () => {
    const made = combinations(variants);
    expect(made).toHaveLength(6);
    expect(made.slice(0, 2)).toEqual([
      { variant: "solid", size: "sm", loading: false },
      { variant: "solid", size: "sm", loading: true },
    ]);
    expect(made).not.toContainEqual({ variant: "link", size: "icon", loading: false });
  });

  it("have names", () => {
    expect(combinations(variants).slice(0, 2).map(combinationName)).toEqual([
      "solid, sm, no loading",
      "solid, sm, loading",
    ]);
    expect(combinationName({ series: 3 })).toBe("series 3");
  });

  it("are counted, and a piece with one look counts once", () => {
    expect(countLooks(button)).toBe(6 * 7 * 3);
    expect(countLooks(aurora)).toBe(1);
    expect(countLooks({ kind: "lib", id: "x", title: "X", description: "X." })).toBe(0);
  });

  it("say what is wrong with them", () => {
    expect(variantProblems(variants)).toEqual([]);
    expect(
      variantProblems({
        axes: { size: ["sm", "sm"], tone: ["calm", "loud"] },
        except: [
          { when: { shape: ["round"] }, why: "" },
          { when: { tone: ["soft"] }, why: "" },
          { when: {}, why: "" },
        ],
      }),
    ).toEqual([
      'the axis "size" has a value twice',
      'an exception names "shape", which is no axis',
      'the axis "tone" has no value "soft"',
      "an exception names no axis",
      "the exceptions leave no combination",
    ]);
  });
});

describe("the order and addresses of the pieces", () => {
  it("goes by category, then by title, with shared code last", () => {
    const lib: Item = { kind: "lib", id: "a", title: "A", description: "A." };
    const bar: Item = { ...lineChart, id: "bar-chart", title: "Bar Chart" };
    const items: Item[] = [lib, aurora, lineChart, bar, button];
    expect(items.sort(inOrder).map(({ id }) => id)).toEqual([
      "button",
      "bar-chart",
      "line-chart",
      "aurora",
      "a",
    ]);
  });

  it("keeps the addresses that 0.1.0 gave", () => {
    expect([button, lineChart, aurora].map(itemHref)).toEqual([
      "/docs/components/button/",
      "/docs/components/line-chart/",
      "/docs/components/aurora/",
    ]);
    expect(itemHref({ kind: "block", id: "analytics-dashboard" })).toBe(
      "/docs/blocks/analytics-dashboard/",
    );
  });

  it("has a page for every kind but shared code, and a heading for every category", () => {
    const without = Object.entries(kinds).filter(([, { page }]) => !page);
    expect(without.map(([kind]) => kind)).toEqual(["lib"]);
    expect(new Set(Object.values(categories)).size).toBe(Object.keys(categories).length);
  });
});
