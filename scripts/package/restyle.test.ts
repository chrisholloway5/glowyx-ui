import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compileStyles, writersOf } from "./compile-styles.ts";
import { type Shape, shapes, slowSelectors } from "./restyle.ts";
import { scopeStyles } from "./scope-css.ts";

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
        inside.split(/[_ ]of[_ ]/)[0]?.includes(part),
      ),
    );
    expect(found).toEqual([]);
  });
});

const ours = ":where([data-slot],.glowyx)";

/** The shapes of one selector. In a class, `&` is written out as CSS has it: `\&`. */
const shapesOf = (selector: string) =>
  slowSelectors(`${selector}{color:red}`).map(({ shape }) => shape);

describe("slowSelectors", () => {
  it.each<[Shape, slow: string, instead: string]>([
    ["brackets", ":where(.\\[\\:where\\(\\&\\>p\\)\\]\\:mt-0>p)", ":where(.x)>:where(p)"],
    ["brackets", ":is(.\\[\\:is\\(\\&_p\\)\\]\\:mt-0 p):hover", ".x p:hover"],
    ["counted", ".x>:nth-child(even of :is(p,:has(p)))", ".x>:nth-child(even of [data-note])"],
    ["style", ".x[style*=contents]>p", ".x.contents>p"],
    [
      "style",
      ".x :is([style*=contents]>*)",
      ".x:has(>:nth-child(n of :where([style*=contents]>*)))",
    ],
    ["place", ".x>tr:last-child>*", ".x>tr:last-child>:where(td,th)"],
    ["place", ".x>li:nth-child(-n+3)>[data-slot=swatch]", ".x>li:nth-child(-n+3)"],
    [
      "place",
      ":first-child>[data-slot=y][data-shape]",
      ":first-child>:where([data-shape])[data-slot=y]",
    ],
    ["sibling", ".x>*+*", ".x>:where(:not(:first-child))"],
    ["sibling", ".x>p~*", ".x>:nth-child(n+2 of p)"],
    ["sibling", `.x${ours}~*`, ".x~*"],
    ["sibling", ".x h2+:where(p,div)", ".x h2+:where(p,ul)"],
    ["place", ".x>li:last-child>span", ".x>li:last-child>a"],
    [
      "sibling",
      "[data-slot=y]+.x>:where([data-size])[data-slot=z]",
      "[data-slot=y]+.x>:where([data-shape])[data-slot=z]",
    ],
    [
      "sibling",
      "[data-slot=y]+.x>:where(.a,.b)[data-slot=z]",
      "[data-slot=y]+.x>:where(.a)[data-slot=z]",
    ],
    ["sibling", `.x${ours}+[data-slot=y]`, `[data-slot=y]+.x${ours}`],
    ["between", ":where(.x>:not(:last-child))", ".x>:where(:not(:last-child))"],
    [
      "sibling",
      ".x:is(:first-child,[data-slot=y]+*)",
      ".x:is(:first-child,[data-slot=y]+:where(.x))",
    ],
  ])("finds %s in %s, and not in %s", (shape, slow, instead) => {
    expect(shapesOf(slow)).toEqual([shape]);
    expect(shapesOf(instead)).toEqual([]);
  });

  it("leaves the brackets that Tailwind writes for *: and group-*:", () => {
    expect(shapesOf(":is(.\\*\\:p-0>*)")).toEqual([]);
    expect(shapesOf(":is(.\\*\\:last\\:p-0>*):last-child")).toEqual([]);
    expect(
      shapesOf(":is(:where(.group):hover .group-hover\\:\\[\\&\\>svg\\]\\:hidden)>svg"),
    ).toEqual([]);
  });

  it("names the class, and has the selector as it stands in the stylesheet", () => {
    expect(slowSelectors("@media print{.flex,.x>*+*{margin:0}}")).toEqual([
      { selector: ".x>*+*", utility: "x", shape: "sibling" },
    ]);
  });
});

/** Rules that can't be written another way without another markup. */
const left: Partial<Record<string, Shape>> = {
  "components/ui/sidenote.tsx": "counted",
  // For the divide-x that an app without Tailwind gives a part of ours. styles.css has it written another way.
  "styles/build.css": "between",
};

describe("the stylesheet", () => {
  it("has no selector that makes a browser slow", async () => {
    const css = await compileStyles();
    const writers = writersOf();
    // An app with Tailwind has the first, and one that loads styles.css the second.
    const found = [...slowSelectors(css), ...slowSelectors(scopeStyles(css))].flatMap(
      ({ selector, utility, shape }) =>
        writers(utility)
          .filter((file) => left[file] !== shape)
          .map((file) => `${file}: ${utility ?? selector} has ${shapes[shape]}`),
    );
    expect([...new Set(found)]).toEqual([]);
  }, 60_000);
});
