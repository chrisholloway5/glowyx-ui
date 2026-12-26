import { describe, expect, it } from "vitest";
import type { KitNode } from "../../apps/figma/src/kit.ts";
import { button, variant, words } from "./small-kit.ts";
import { shareTexts } from "./texts.ts";

const propertiesOf = (nodes: readonly KitNode[]) =>
  nodes.map((node) => (node.kind === "text" ? node.property : undefined));
const title = (text: string) => words(text, { name: "title" });

describe("the words that a designer may change", () => {
  it("are those that every variant shares", () => {
    const { texts, variants } = shareTexts([
      variant({ size: "sm" }, button([title("Save"), words("Now")])),
      variant({ size: "md" }, button([title("Save"), words("Later")])),
    ]);
    expect(texts).toEqual({ title: "Save" });
    for (const { node } of variants)
      expect(propertiesOf(node.children)).toEqual(["title", undefined]);
  });

  it("have a number when several layers have one name", () => {
    const { texts } = shareTexts([variant({}, button([title("One"), title("Two")]))]);
    expect(texts).toEqual({ title: "One", "title 2": "Two" });
  });

  it("leave out words in several looks, for a property has only one", () => {
    const [run] = words("Pay ").runs;
    if (!run) throw new Error("no words");
    const mixed = words("", { runs: [run, { ...run, text: "now", weight: 700 }] });
    expect(shareTexts([variant({}, button([mixed]))]).texts).toEqual({});
  });

  it("are none in a table, whose list of them would help nobody", () => {
    const cells = Array.from({ length: 9 }, (_, at) => title(`Cell ${at}`));
    expect(shareTexts([variant({}, button(cells))]).texts).toEqual({});
  });
});
