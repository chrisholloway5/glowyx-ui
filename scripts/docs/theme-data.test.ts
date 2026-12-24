import { transform } from "lightningcss";
import { expect, it } from "vitest";
import { themeSort } from "../../apps/docs/src/content/kinds.ts";
import type { MakerFont, ThemeStart } from "../../apps/docs/src/theme/starts.ts";
import { titleOf } from "../../apps/docs/src/theme/wear.ts";
import { loadItems } from "../items/load.ts";
import { themeFiles } from "./assets/themes.ts";
import { themeData } from "./pages/theme-data.ts";

const all = await loadItems();
const themes = all.filter(({ kind, id }) => kind === "theme" && themeSort(id) === "theme");
const files = themeData(all);

/** The list that a written file has under a name, each row of it on a line of its own. */
const listOf = <Row>(file: string, name: string): Row[] =>
  ((files.get(`generated/${file}.ts`) ?? "").split(`const ${name}:`)[1] ?? "")
    .split("\n")
    .filter((line) => line.startsWith("  {"))
    .map((line) => JSON.parse(line.replace(/,$/, "")) as Row);

it("gives the maker every colour theme to start from", () => {
  const starts = listOf<ThemeStart>("theme-starts", "themeStarts");
  expect(starts.map(({ id }) => id)).toEqual(themes.map(({ id }) => id));
  expect(starts).toContainEqual({
    id: "theme",
    title: "Glowyx theme",
    brand: "#2351de",
    radius: 1,
  });
});

it("gives it the pairings, and fonts for a whole interface with where they come from", () => {
  const fonts = listOf<MakerFont>("maker-fonts", "makerFonts");
  const ids = fonts.map(({ id }) => id);
  const pairings = all.filter((item) => item.kind === "font" && item.pairing).map(({ id }) => id);
  expect(ids).toEqual(expect.arrayContaining([...pairings, "font-onest", "font-source-serif-4"]));
  expect(ids).not.toContain("font-jetbrains-mono");
  for (const { id, group, heading, mono, from } of fonts) {
    expect(Boolean(heading && mono), id).toBe(group === "Pairings");
    expect(from.length, id).toBeGreaterThan(0);
    for (const { name, sheets } of from) expect(sheets[0], id).toContain(name);
  }
});

it("writes each theme as the site wears it, with its title and its values", async () => {
  const written = await themeFiles(all, new Set(["button"]));
  const others = themes.filter(({ id }) => id !== "theme");
  expect(written.size).toBe(others.length * 2);
  for (const { id, title } of others) {
    const css = String(written.get(`themes/${id}.css`));
    expect(titleOf(css)).toBe(title);
    expect(css, id).not.toMatch(new RegExp(`\\.${id}(?![\\w-])|@layer|:host`));
    expect(transform({ filename: id, code: new TextEncoder().encode(css) }).warnings).toEqual([]);
    expect(JSON.parse(String(written.get(`themes/${id}.json`)))).toHaveProperty("dark.primary");
  }
});
