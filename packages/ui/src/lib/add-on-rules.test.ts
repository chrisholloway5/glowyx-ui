import { describe, expect, it } from "vitest";
import {
  type AddOnGroupRule,
  type AddOnOptionRule,
  type AddOnRules,
  choose,
  extraOf,
  freeOf,
  mostOf,
  offBy,
  onThePlate,
  withClosed,
  wrongGroups,
} from "./add-on-rules.js";

const group = (
  rule: Partial<AddOnGroupRule>,
  prices: Record<string, AddOnOptionRule["price"]>,
  options: Partial<AddOnOptionRule> = {},
) => ({
  rule: {
    type: "multiple",
    min: 0,
    max: undefined,
    included: 0,
    freeRule: "dearest",
    parent: undefined,
    ...rule,
  } satisfies AddOnGroupRule,
  options: new Map(
    Object.entries(prices).map(([value, price]) => [
      value,
      { price, max: undefined, disabled: false, ...options },
    ]),
  ),
});

const cafe: AddOnRules = new Map([
  ["drink", group({ type: "amounts" }, { latte: "3.00", water: undefined })],
  [
    "size",
    group(
      { type: "single", min: 1, max: 1, parent: { group: "drink", option: "latte" } },
      { small: undefined, large: "0.50" },
    ),
  ],
]);

const extras = (rule: Partial<AddOnGroupRule>) =>
  new Map([["extras", group(rule, { a: 0.1, b: 0.2, c: "1.50", d: undefined, e: -0.5 })]]);

describe("extraOf", () => {
  it("adds 0.1 and 0.2 exactly", () => {
    expect(extraOf(extras({}), { extras: { a: 1, b: 1 } }, "EUR")).toBe("0.30");
  });

  it("counts what stands in an option as often as the option", () => {
    expect(extraOf(cafe, { drink: { latte: 2 }, size: { large: 1 } }, "EUR")).toBe("7.00");
  });

  it("takes off what is cheaper", () => {
    expect(extraOf(extras({}), { extras: { c: 1, e: 1 } }, "EUR")).toBe("1.00");
  });
});

describe("freeOf", () => {
  it("frees the dearest, or the first that were chosen", () => {
    const plate = { extras: { a: 2, c: 1, d: 1, e: 1 } };
    expect([...freeOf(extras({ included: 2 }), plate, "extras")]).toEqual([
      ["c", 1],
      ["a", 1],
    ]);
    expect([...freeOf(extras({ included: 2, freeRule: "first" }), plate, "extras")]).toEqual([
      ["a", 2],
    ]);
    expect(extraOf(extras({ included: 2 }), plate, "EUR")).toBe("-0.40");
  });
});

describe("the plate", () => {
  it("holds nothing of a closed group, nothing unknown and no 0", () => {
    const choices = { drink: { latte: 0, water: 1, beer: 1 }, size: { large: 1 }, other: { x: 1 } };
    expect(onThePlate(cafe, choices)).toEqual({ drink: { water: 1 } });
  });

  it("gets back what a group held when it closed, and not what its owner has emptied", () => {
    const before = { drink: { latte: 1 }, size: { large: 1 } };
    expect(withClosed(cafe, { drink: { water: 1 } }, before)).toEqual({
      drink: { water: 1 },
      size: { large: 1 },
    });
    expect(withClosed(cafe, { drink: { latte: 1 } }, before)).toEqual({ drink: { latte: 1 } });
    expect(withClosed(cafe, {}, before)).toEqual({ size: { large: 1 } });
  });

  it("keeps the order in which things were chosen", () => {
    const keys = (amount: number, option: string) =>
      Object.keys(
        choose({ extras: { a: 1, b: 1 } }, "extras", option, amount, "amounts").extras ?? {},
      );
    expect(keys(2, "a")).toEqual(["a", "b"]);
    expect(keys(1, "c")).toEqual(["a", "b", "c"]);
    expect(keys(0, "a")).toEqual(["b"]);
    expect(choose({ size: { small: 1 } }, "size", "large", 1, "single")).toEqual({
      size: { large: 1 },
    });
  });
});

describe("the limits", () => {
  it("say how many are missing or too many", () => {
    const { rule } = group({ min: 2, max: 4 }, {});
    expect([0, 1, 2, 4, 6].map((count) => offBy(rule, count))).toEqual([-2, -1, 0, 0, 2]);
  });

  it("don't ask anything of a closed group", () => {
    expect(wrongGroups(cafe, { drink: { water: 1 } })).toEqual([]);
    expect(wrongGroups(cafe, { drink: { latte: 1 } })).toEqual(["size"]);
  });

  it("know the most that can be chosen", () => {
    expect(mostOf(extras({}), "extras")).toBe(5);
    expect(mostOf(cafe, "size")).toBe(1);
    expect(mostOf(cafe, "drink")).toBe(Number.POSITIVE_INFINITY);
    const soldOut = new Map([["x", group({ type: "amounts" }, { a: 1 }, { disabled: true })]]);
    expect(mostOf(soldOut, "x")).toBe(0);
  });
});
