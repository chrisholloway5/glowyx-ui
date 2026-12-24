import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import * as fallbacks from "../../packages/ui/src/lib/font-fallbacks.ts";
import { fontList, fontPairings } from "../../packages/ui/src/lib/font-list.ts";
import { loadItems } from "../items/load.ts";
import { googleFonts } from "../registry/font.ts";
import { cssFiles } from "./css-files.ts";
import { dataOf } from "./data.ts";
import { fileOf, handWritten } from "./write.ts";

const items = await loadItems();
const fonts = items.flatMap((item) => (item.kind === "font" ? [item] : []));

it.each(["font-list", "font-fallbacks"] as const)(
  "has the fonts as their entries say in %s: else run node scripts/fonts/write.ts",
  (id) => {
    expect(readFileSync(fileOf(id), "utf8").replace(handWritten, "")).toBe(dataOf(items)[id]);
  },
);

it("lists every font that has a registry item, and no other", () => {
  const listed = [...fontList, ...fontPairings].map(({ id }) => id);
  expect([...listed].sort()).toEqual(fonts.map(({ id }) => id).sort());
});

it("spells each family as next/font does", () => {
  const google = googleFonts();
  expect(fontList.filter(({ family }) => !google[family])).toEqual([]);
});

it("takes over what an entry says", () => {
  expect(fontList.find(({ id }) => id === "font-inter")).toMatchObject({
    family: "Inter",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    package: "@fontsource-variable/inter",
  });
  expect(fontPairings.find(({ id }) => id === "font-pairing-bookish")).toEqual({
    id: "font-pairing-bookish",
    title: "Bookish",
    heading: "font-fraunces",
    body: "font-source-sans-3",
    mono: "font-source-code-pro",
    suits: "blogs, food and crafts",
  });
});

it("makes a stylesheet for each font with a stand-in, which says how to use it", () => {
  const files = cssFiles(fallbacks);
  expect(files.get("inter.css")).toBe(
    `/* A stand-in while the font loads. Use it with: font-family: "Inter Variable", "Inter Fallback", ui-sans-serif, system-ui, sans-serif; */\n${fallbacks.fontFallbackCss("font-inter").css}`,
  );
  expect(files.has("noto-sans-jp.css")).toBe(false);
});
