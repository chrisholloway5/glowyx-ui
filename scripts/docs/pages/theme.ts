import type { StylesItem, ThemeItem } from "../../../apps/docs/src/content/item.ts";
import { itemHref, type ThemeSort, themeSort } from "../../../apps/docs/src/content/kinds.ts";
import { near, wheelOf } from "../../../apps/docs/src/site/themes/theme-list.ts";
import { tokensOf } from "../../../apps/docs/src/theme/theme-file.ts";
import { docsPage, entryImport, examplesIn, pageFileOf, route, templateImport } from "./route.ts";
import { cardsCss, classCss, classFile, themeText, wornCss } from "./theme-classes.ts";
import type { PageWriter } from "./types.ts";

const CARDS = "generated/theme-cards.css";

/** The page of each sort. All but a theme's stand in preset-page.tsx. */
const templates: Readonly<Record<ThemeSort, readonly [name: string, file: string]>> = {
  theme: ["ThemePage", "theme-page"],
  preset: ["PresetPage", "preset-page"],
  mode: ["ModePage", "preset-page"],
  style: ["StylePage", "preset-page"],
};

/** The CSS that a page wears beside the site's: the classes of a preset or a style, and the themes close to a theme. */
function cssOf({ id }: ThemeItem, wheel: readonly ThemeItem[]): string {
  const sort = themeSort(id);
  if (sort === "preset" || sort === "style") return classCss(id);
  if (sort === "mode") return "";
  return near(wheel, id)
    .map((other) => wornCss(other.id, tokensOf(themeText(other.id))))
    .join("");
}

function pagesOf(item: ThemeItem | StylesItem, wheel: readonly ThemeItem[]): [string, string][] {
  const sort = themeSort(item.id);
  const [name, file] = templates[sort];
  const css = cssOf(item, wheel);
  // Ready styles have some.
  const examples = "examples" in item ? examplesIn(item.examples) : undefined;
  const page: [string, string] = [
    pageFileOf(item),
    route({
      path: itemHref(item),
      imports: [
        ...(css ? [`import "@/${classFile(item.id)}";`] : []),
        entryImport(item),
        ...(examples?.imports ?? []),
        templateImport(name, file),
      ],
      page: `<${name} item={item}${examples ? ` ${examples.prop}` : ""} />`,
    }),
  ];
  return css ? [page, [classFile(item.id), css]] : [page];
}

/** The gallery of themes, presets, modes and styles, and the page of each. */
export const themePages: PageWriter = (all) => {
  const themes = all.filter((item) => item.kind === "theme");
  if (themes.length === 0) return new Map();
  const wheel = wheelOf(
    themes.filter(({ id }) => themeText(id)),
    themeText,
  );
  return new Map([
    [
      docsPage("themes"),
      route({
        path: "/docs/themes/",
        imports: [`import "@/${CARDS}";`, templateImport("ThemesPage", "themes-page")],
        page: "<ThemesPage />",
      }),
    ],
    [CARDS, cardsCss(themes)],
    ...themes.flatMap((item) => pagesOf(item, wheel)),
  ]);
};
