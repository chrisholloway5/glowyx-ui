import { describe, expect, it } from "vitest";
import { type Entry, findPieces } from "./find-pieces";

const entry = (title: string, description: string, ...keywords: string[]): Entry => ({
  id: title,
  title,
  href: "/",
  description,
  keywords,
});
const groups = [
  {
    id: "forms",
    title: "Forms and inputs",
    entries: [
      entry("Checkbox", "A box to tick.", "tick box"),
      entry("Select", "Pick one option from a list.", "dropdown list"),
    ],
  },
  {
    id: "overlays",
    title: "Overlays",
    entries: [entry("Dialog", "A window over the page.", "modal", "colour picker window")],
  },
];
const found = (query: string) =>
  findPieces(groups, query).flatMap(({ entries }) => entries.map(({ title }) => title));

describe("findPieces", () => {
  it("shows everything until something is typed", () => {
    expect(findPieces(groups, "  ")).toBe(groups);
  });

  it("finds a piece by its title, another name for it or what it is for", () => {
    expect(found("dia")).toEqual(["Dialog"]);
    expect(found("Modal")).toEqual(["Dialog"]);
    expect(found("option")).toEqual(["Select"]);
    expect(found("color")).toEqual(["Dialog"]);
  });

  it("asks that every word fits, each at the start of a word", () => {
    expect(found("drop list")).toEqual(["Select"]);
    expect(found("drop window")).toEqual([]);
    expect(found("ialog")).toEqual([]);
  });

  it("finds a name written as one word or as two", () => {
    expect(found("tickbox")).toEqual(["Checkbox"]);
    expect(found("check box")).toEqual(["Checkbox"]);
  });

  it("leaves out the groups with nothing in them", () => {
    expect(findPieces(groups, "modal").map(({ id }) => id)).toEqual(["overlays"]);
  });
});
