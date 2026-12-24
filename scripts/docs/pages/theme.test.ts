import { describe, expect, it } from "vitest";
import type { ThemeItem } from "../../../apps/docs/src/content/item.ts";
import { tokensOf } from "../../../apps/docs/src/theme/theme-file.ts";
import { loadItems } from "../../items/load.ts";
import { themePages } from "./theme.ts";
import { themeText, wornCss } from "./theme-classes.ts";

const all = await loadItems();
const themes = all.filter((item): item is ThemeItem => item.kind === "theme");
const files = themePages(all);
const page = (id: string) => `app/docs/(pieces)/themes/${id}/page.tsx`;
const made = (id: string): ThemeItem => ({
  kind: "theme",
  id,
  title: id,
  description: "To come.",
  category: "themes",
  keywords: ["one"],
});

describe("themePages", () => {
  it("gives the gallery and every piece a route", () => {
    expect([...files.keys()]).toContain("app/docs/(pieces)/themes/page.tsx");
    for (const { id } of themes) expect(files.has(page(id)), id).toBe(true);
  });

  it("gives each sort its own page, and the classes of a piece to that page alone", () => {
    const routes = themePages(
      ["theme-sea", "preset-gap", "mode-paper", "effect-dots"].map((id) => made(id)),
    );
    const names = ["theme-sea", "preset-gap", "mode-paper", "effect-dots"].map(
      (id) => /<(\w+Page) /.exec(routes.get(page(id)) ?? "")?.[1],
    );
    expect(names).toEqual(["ThemePage", "PresetPage", "ModePage", "StylePage"]);
    expect(routes.get(page("preset-gap"))).toContain(
      'import "@/generated/theme-css/preset-gap.css"',
    );
    expect(routes.get(page("theme-sea"))).not.toContain("theme-css");
    expect(routes.has("generated/theme-css/mode-paper.css")).toBe(false);
  });

  it("brings the colours of the themes that a theme's page ends with", () => {
    // A made-up theme has no file, so only our own stands on the wheel.
    const routes = themePages([...themes.filter(({ id }) => id === "theme"), made("theme-sea")]);
    expect(routes.get("generated/theme-css/theme-sea.css")).toContain('[data-wears="theme"]');
    expect(routes.has("generated/theme-css/theme.css")).toBe(false);
  });

  it("writes nothing for a library without a theme", () => {
    expect(themePages(all.filter(({ kind }) => kind !== "theme")).size).toBe(0);
  });
});

describe("the CSS of the cards", () => {
  it("dresses a card in its theme by day and by night", () => {
    const css = wornCss("theme", tokensOf(themeText("theme")));
    expect(css).toMatch(/^\[data-wears="theme"\]\{--background:oklch/);
    expect(css).toMatch(/\n\.dark \[data-wears="theme"\]\{.*--primary:oklch/);
  });

  // The gallery loads it for all of them, so it holds what a card shows and no more.
  it("takes less than 2 kB for each theme", () => {
    for (const { id } of themes.filter((item) => item.id.startsWith("theme"))) {
      expect(wornCss(id, tokensOf(themeText(id))).length, id).toBeLessThan(2000);
    }
  });
});
