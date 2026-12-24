import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = join(import.meta.dirname, "../../packages/ui/src");

const files = readdirSync(source, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
  .map((file) => file.replaceAll("\\", "/"));

/** What stands inside each `:has()` of a text, and inside each `has-[]` of Tailwind's. */
function insidesOfHas(text: string): string[] {
  return Array.from(text.matchAll(/:has(?=\()|\bhas-(?=\[)/g), ({ 0: { length }, index }) => {
    const start = index + length;
    let depth = 0;
    for (let at = start; at < text.length; at++) {
      if ("([".includes(text.charAt(at))) depth++;
      if (")]".includes(text.charAt(at)) && --depth === 0) return text.slice(start + 1, at);
    }
    return "";
  });
}

describe("insidesOfHas", () => {
  it("finds the inside of each, with the brackets in it", () => {
    expect(insidesOfHas("a:has(>b:is(c,d)):empty has-[>[data-slot=e]:empty]:hidden")).toEqual([
      ">b:is(c,d)",
      ">[data-slot=e]:empty",
    ]);
  });
});

/**
 * With one of these inside a `:has()`, anywhere in the stylesheet, Chrome looks at all that is around an
 * element again whenever a text or an inline style in it changes: up to the whole page, for each step of
 * a slider and each word of an answer that is being written. The other way round costs nothing: ask
 * for what is there and not for what is empty, or let the empty element carry the class itself.
 */
describe("what makes a page be looked at again as a text or an inline style changes", () => {
  it.each([":empty", "[style"])("%s stands in no :has()", (part) => {
    const found = files.filter((file) =>
      insidesOfHas(readFileSync(join(source, file), "utf8")).some((inside) =>
        // What `:nth-child(1 of …)` names costs nothing: Chrome doesn't watch it.
        inside.split("_of_")[0]?.includes(part),
      ),
    );
    expect(found).toEqual([]);
  });
});
