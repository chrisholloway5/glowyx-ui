import { describe, expect, it } from "vitest";
import { orderGroups, type PanelGroup, panelStyles, splitGroups } from "./small-multiples-data.js";

const options = {
  index: "month",
  groupKey: "city",
  keys: ["sales"],
  kind: "label",
  locale: "en-US",
  timeZone: "UTC",
} as const;
const row = (city: string, month: string, sales: number | null) => ({ city, month, sales });

describe("splitGroups", () => {
  it("gives every group the same rows, and null where it has none", () => {
    const { names, groups } = splitGroups(
      [row("Leeds", "Jan", 1), row("Leeds", "Feb", 2), row("York", "Feb", 3)],
      options,
    );
    expect(names).toEqual(["Jan", "Feb"]);
    expect(groups).toEqual([
      { name: "Leeds", values: [[1, 2]] },
      { name: "York", values: [[null, 3]] },
    ]);
  });

  it("puts a month that only a later group has where that group has it", () => {
    const { names, groups } = splitGroups(
      [
        row("Leeds", "Jan", 1),
        row("Leeds", "Mar", 3),
        row("York", "Jan", 4),
        row("York", "Feb", 5),
        row("York", "Mar", 6),
        row("York", "Apr", 7),
      ],
      options,
    );
    expect(names).toEqual(["Jan", "Feb", "Mar", "Apr"]);
    expect(groups[0]?.values).toEqual([[1, null, 3, null]]);
    expect(groups[1]?.values).toEqual([[4, 5, 6, 7]]);
  });

  it("takes rows that aren't sorted by group", () => {
    const { names, groups } = splitGroups(
      [row("A", "Jan", 1), row("B", "Jan", 2), row("A", "Feb", 3), row("B", "Feb", 4)],
      options,
    );
    expect(names).toEqual(["Jan", "Feb"]);
    expect(groups.map(({ values }) => values[0])).toEqual([
      [1, 3],
      [2, 4],
    ]);
  });

  it("counts the later of two rows at one place", () => {
    expect(splitGroups([row("A", "Jan", 1), row("A", "Jan", 9)], options).groups).toEqual([
      { name: "A", values: [[9]] },
    ]);
  });

  it("sorts times and numbers, and writes them in full", () => {
    const times = splitGroups([row("A", "2026-03-02", 2), row("B", "2026-03-01", 1)], {
      ...options,
      kind: "time",
    });
    expect(times.names).toEqual(["Mar 1, 2026", "Mar 2, 2026"]);
    expect(times.groups[0]?.values).toEqual([[null, 2]]);
    const numbers = splitGroups(
      [
        { city: "A", month: 1000, sales: 2 },
        { city: "A", month: 5, sales: 1 },
      ],
      { ...options, kind: "number" },
    );
    expect(numbers.names).toEqual(["5", "1,000"]);
  });

  it("has nothing for no rows", () => {
    expect(splitGroups([], options)).toEqual({ rows: [], names: [], groups: [] });
  });
});

describe("orderGroups", () => {
  const group = (name: string, ...values: (number | null)[]): PanelGroup => ({
    name,
    values: [values],
  });
  const groups = [
    group("Step 10", 5, 8),
    group("Step 2", 9, 7),
    group("Empty", null, null),
    group("Late", null, 20),
  ];
  const names = (order: Parameters<typeof orderGroups>[1]) =>
    orderGroups(groups, order, "en-US").map(({ name }) => name);

  it("keeps the order given, or goes by name with numbers as numbers", () => {
    expect(names("given")).toEqual(["Step 10", "Step 2", "Empty", "Late"]);
    expect(names("name")).toEqual(["Empty", "Late", "Step 2", "Step 10"]);
  });

  it("goes by the last value or by the change, with a group without values at the end", () => {
    expect(names("last")).toEqual(["Late", "Step 10", "Step 2", "Empty"]);
    expect(names("change")).toEqual(["Step 10", "Late", "Step 2", "Empty"]);
  });
});

describe("panelStyles", () => {
  it("has a rule for each number of columns, up to the panels there are", () => {
    const { css } = panelStyles(3, "auto", "10rem", false);
    expect(css.match(/repeat\(\d/g)).toEqual(["repeat(1", "repeat(2", "repeat(3"]);
    expect(css).toContain("(min-width:calc(2 * (10rem) + 1 * 1.5rem)) and (not (min-width:calc(3");
    expect(panelStyles(30, 4, "10rem", false).css).not.toContain("repeat(5");
    expect(panelStyles(30, "auto", "10rem", false).css).not.toContain("repeat(9");
  });

  it("has a name of its own for each, and nothing that React 18 would change or that leaves the rule", () => {
    const one = panelStyles(3, "auto", "8rem", false);
    expect(one.name).not.toBe(panelStyles(3, "auto", "10rem", false).name);
    expect(one.name).not.toBe(panelStyles(3, "auto", "8rem", true).name);
    expect(one.css).not.toMatch(/[&<>"']/);
    expect(panelStyles(3, "auto", "1px)}body{display:none", false).css).not.toContain("body");
  });
});
