import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { choiceClasses } from "./choice-styles.js";

const { surface, size, selected, states, mark } = choiceClasses;
const sizes = Object.entries(size);

describe("choiceClasses", () => {
  // As a card puts them together: cn must leave them as they are, or a class is lost.
  it.each(sizes)("holds no class that another one overrides: %s", (_name, room) => {
    const raw = `${surface} ${room} ${selected} ${states}`;
    expect(cn(raw).split(" ").sort()).toEqual(raw.split(" ").sort());
  });

  it("changes no width, padding or gap when chosen", () => {
    // `border-…` sets a colour here: a width would be a number.
    const named = selected.split(" ").map((name) => name.split(":").at(-1) ?? "");
    expect(
      named.filter((name) => /^(border(-\d|$)|[pm][xytbse]?-|gap|size|[hw]-)/.test(name)),
    ).toEqual([]);
    expect(selected).toContain("has-data-checked:inset-ring ");
  });

  it.each([
    ["chosen", selected, /forced-colors:has-data-checked:border-\[Highlight\]/],
    ["an option chosen", selected, /forced-colors:data-selected:border-\[Highlight\]/],
    ["wrong", states, /forced-colors:data-invalid:border-dashed/],
    ["disabled", states, /forced-colors:\S*data-disabled\S*:border-\[GrayText\]/],
    ["the round mark", mark.round, /forced-colors:data-checked:bg-\[Highlight\]/],
    ["the square mark", mark.square, /forced-colors:in-data-selected:bg-\[Highlight\]/],
  ])("shows it in forced colours: %s", (_name, classes, rule) => {
    expect(classes).toMatch(rule);
  });

  it("lets the text of a disabled choice be selected", () => {
    expect(`${surface} ${states}`).not.toMatch(/select-none|pointer-events-none/);
  });
});
