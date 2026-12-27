import { describe, expect, it } from "vitest";
import { propertyNames, withNames } from "./properties.ts";
import { button, variant, words } from "./small-kit.ts";

const names = (layers: string[], component: string, taken?: string[]) => [
  ...propertyNames(layers, component, taken).values(),
];

describe("the name of a property for words", () => {
  it("leaves out what the component is called", () => {
    expect(names(["dialog-title", "dialog-close 2"], "dialog")).toEqual(["title", "close 2"]);
    expect(names(["choice-chip-label", "choice-chip-label 2"], "choice-chips")).toEqual([
      ...["label", "label 2"],
    ]);
  });

  it("is only that these are the words where the layer is the component", () => {
    expect(names(["badge"], "badge")).toEqual(["text"]);
  });

  it("keeps the words of a layer of something else, and of one that only begins alike", () => {
    expect(names(["field-label", "date-head"], "date-picker")).toEqual([
      "field label",
      "date head",
    ]);
  });

  it("stays long where two would be called the same, or the same as a choice of the component", () => {
    expect(names(["alert-text", "text"], "alert")).toEqual(["alert text", "text"]);
    expect(names(["alert-icon"], "alert", ["icon"])).toEqual(["alert icon"]);
    expect(names(["badge"], "badge", ["text"])).toEqual(["badge"]);
  });
});

it("renames the layers with the properties, and has none for a slash", () => {
  const word = (name: string, text: string) => words(text, { name, property: name });
  const node = button([word("date-tile-head", "March"), word("literal", "/")]);
  const set = { texts: { "date-tile-head": "March", literal: "/" }, variants: [variant({}, node)] };
  const { texts, variants } = withNames(set, "date-tile");
  expect(texts).toEqual({ head: "March" });
  expect(variants[0]?.node.children).toMatchObject([{ property: "head" }, { name: "literal" }]);
  expect(variants[0]?.node.children[1]).not.toHaveProperty("property");
});
