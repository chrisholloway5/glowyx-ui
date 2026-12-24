import type { ThemeItem } from "../../../apps/docs/src/content/item.ts";
import { itemHref, type ThemeSort, themeSort } from "../../../apps/docs/src/content/kinds.ts";
import { docsPage, entryImport, pageFileOf, route, templateImport } from "./route.ts";
import { cardsCss, classCss, classFile } from "./theme-classes.ts";
import type { PageWriter } from "./types.ts";

const CARDS = "generated/theme-cards.css";

/** The page of each sort. All but a theme's stand in preset-page.tsx. */
const templates: Readonly<Record<ThemeSort, readonly [name: string, file: string]>> = {
  theme: ["ThemePage", "theme-page"],
  preset: ["PresetPage", "preset-page"],
  mode: ["ModePage", "preset-page"],
  style: ["StylePage", "preset-page"],
};

function pagesOf(item: ThemeItem): [string, string][] {
  const sort = themeSort(item.id);
  const [name, file] = templates[sort];
  const classes = sort === "preset" || sort === "style";
  const page: [string, string] = [
    pageFileOf(item),
    route({
      path: itemHref(item),
      imports: [
        ...(classes ? [`import "@/${classFile(item.id)}";`] : []),
        entryImport(item),
        templateImport(name, file),
      ],
      page: `<${name} item={item} />`,
    }),
  ];
  return classes ? [page, [classFile(item.id), classCss(item.id)]] : [page];
}

/** The gallery of themes, presets, modes and styles, and the page of each. */
export const themePages: PageWriter = (all) => {
  const themes = all.filter((item): item is ThemeItem => item.kind === "theme");
  if (themes.length === 0) return new Map();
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
    ...themes.flatMap(pagesOf),
  ]);
};
