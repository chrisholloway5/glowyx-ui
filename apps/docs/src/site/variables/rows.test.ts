import { describe, expect, it } from "vitest";
import { countOf, findVariables, type VariableGroup, type VariableRow } from "./rows.ts";

const row = (name: string, what: string): VariableRow => [name, "color", what, "red"];
const groups: VariableGroup[] = [
  {
    id: "colors",
    title: "Colours",
    lead: "",
    parts: [
      {
        id: "",
        title: "",
        rows: [
          row("card", "Boxes that lie on the page."),
          row("card-foreground", "Text on a card."),
          row("ring", "The ring round what has the keyboard's focus."),
        ],
      },
    ],
  },
  {
    id: "components",
    title: "Components",
    lead: "",
    parts: [
      { id: "dock", title: "Dock", rows: [row("glowyx-dock-scale", "How large it grows.")] },
      { id: "marquee", title: "Marquee", rows: [row("glowyx-marquee-gap", "Room between.")] },
    ],
  },
];
const names = (query: string) =>
  findVariables(groups, query).flatMap(({ parts }) =>
    parts.flatMap(({ rows }) => rows.map(([name]) => name)),
  );

describe("findVariables", () => {
  it("finds a variable however its name is written", () => {
    for (const query of [
      "--card-foreground",
      "var(--card-foreground)",
      "Card foreground",
      "card-f",
    ])
      expect(names(query), query).toEqual(["card-foreground"]);
  });

  it("finds by what it is for, by its group in either spelling, and by its piece", () => {
    expect(names("focus")).toEqual(["ring"]);
    expect(names("color ring")).toEqual(["ring"]);
    expect(names("colour ring")).toEqual(["ring"]);
    expect(names("dock")).toEqual(["glowyx-dock-scale"]);
  });

  it("leaves out the parts and groups in which nothing fits", () => {
    const [only, ...others] = findVariables(groups, "marquee");
    expect(others).toEqual([]);
    expect(only?.parts.map(({ id }) => id)).toEqual(["marquee"]);
    expect(findVariables(groups, "nothing like it")).toEqual([]);
  });

  it("gives all of them without a word", () => {
    expect(findVariables(groups, " -- ")).toBe(groups);
    expect(groups.map(countOf)).toEqual([3, 2]);
  });
});
