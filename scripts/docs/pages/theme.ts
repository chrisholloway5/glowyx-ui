import { hasPage, itemHref } from "../../../apps/docs/src/content/kinds.ts";
import { entryImport, overviewOf, pageFileOf, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** The gallery of themes, presets, modes and styles, and the page of each. */
export const themePages: PageWriter = (all) =>
  new Map([
    ...overviewOf("themes", all.filter(hasPage)),
    ...all.flatMap((item): [string, string][] =>
      item.kind === "theme"
        ? [
            [
              pageFileOf(item),
              route({
                path: itemHref(item),
                imports: [entryImport(item), templateImport("ThemePage", "theme-page")],
                page: "<ThemePage item={item} />",
              }),
            ],
          ]
        : [],
    ),
  ]);
