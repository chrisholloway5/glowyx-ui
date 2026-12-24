/** The CSS of themes, presets and styles as the pages about them wear it: on a card, or on a page of its own. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Item } from "../../../apps/docs/src/content/item.ts";
import { themeSort } from "../../../apps/docs/src/content/kinds.ts";
import { plainCss } from "../../../apps/docs/src/site/themes/class-file.ts";
import { shownOn } from "../../../apps/docs/src/site/themes/theme-list.ts";
import { type ThemeTokens, tokensOf } from "../../../apps/docs/src/theme/theme-file.ts";
import { repo } from "../../items/load.ts";

/** Where a piece's page finds the CSS of its classes. */
export const classFile = (id: string) => `generated/theme-css/${id}.css`;

const HEAD = "/* Written by scripts/docs/write-pages.ts. Don't edit it. */\n";

/** What is seen of a theme on its card. */
const ON_CARD =
  /^--(?:background|foreground|card|card-foreground|muted|muted-foreground|primary|primary-foreground|accent|accent-foreground|border|input|ring|success|warning|destructive|chart-[1-5]|radius)$/;

/** A theme's file. A made-up piece in a test has none. */
export function themeText(id: string): string {
  const file = id === "theme" ? "styles/tokens.css" : `themes/${id}.css`;
  const path = join(repo, "packages", "ui", "src", file);
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

const lines = (values: Readonly<Record<string, string>>) =>
  Object.entries(values)
    .filter(([name]) => ON_CARD.test(name))
    .map(([name, value]) => `${name}:${value}`)
    .join(";");

/** `data-wears="theme-forest"` has the forest's colours, whatever the page wears, and by night its dark ones. */
export function wornCss(id: string, { light, dark }: ThemeTokens): string {
  const card = `[data-wears="${id}"]`;
  return `${card}{${lines(light)}}\n.dark ${card}{${lines(dark)}}\n`;
}

/** What the gallery wears: each theme on its card, and the few classes that a preset or a style shows there. */
export function cardsCss(all: readonly Item[]): string {
  const parts = all.flatMap((item) => {
    const css = item.kind === "theme" ? themeText(item.id) : "";
    if (!css) return [];
    const sort = themeSort(item.id);
    if (sort === "theme") return [wornCss(item.id, tokensOf(css))];
    if (sort === "mode") return [];
    return [
      plainCss(
        css,
        shownOn(item.id, css).shown.map(({ name }) => name),
      ),
    ];
  });
  return HEAD + parts.join("");
}

/** Every class of a preset or a style, for its own page. */
export const classCss = (id: string): string => HEAD + plainCss(themeText(id));
