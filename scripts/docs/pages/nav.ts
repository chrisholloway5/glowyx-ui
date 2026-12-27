import {
  allOf,
  hasWords,
  type ListedCategory,
} from "../../../apps/docs/src/content/category-words.ts";
import { functionsOf, isHelper } from "../../../apps/docs/src/content/helpers.ts";
import type { Item, PageItem } from "../../../apps/docs/src/content/item.ts";
import { categories, hasPage, isDrawn, kinds } from "../../../apps/docs/src/content/kinds.ts";
import { ownPages } from "../../../apps/docs/src/content/pages.ts";
import { counts } from "../../../apps/docs/src/lists/counts.ts";
import { type PackedCategory, titleOfId } from "../../../apps/docs/src/site/nav.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

const afterDocs = (path: string) => path.replace("/docs/", "");

/** The pieces that the sidebar names one by one: what is drawn, and the hooks. */
const isListed = (item: Item): item is PageItem & { category: ListedCategory } =>
  hasPage(item) && (isDrawn(item) || item.kind === "hook") && hasWords(item.category);

/** The page with every piece of a category. The hooks have one of their own already. */
export const categoryPath = (id: ListedCategory) =>
  id === "hooks" ? "/docs/hooks/" : (`/docs/categories/${id}/` as const);

/** The pages that hold all of a kind, each with the number of what is on it. */
function doorsOf(items: readonly PageItem[], helpers: number) {
  const many = (page: string) => items.filter(({ kind }) => kinds[kind].page === page).length;
  // A pairing is made of fonts that are counted already.
  const fonts = items.filter((item) => item.kind === "font" && !item.pairing).length;
  const numbers: Readonly<Record<string, number>> = {
    "/docs/components/": many("components"),
    "/docs/templates/": many("templates"),
    "/docs/blocks/": many("blocks"),
    "/docs/icons/": counts.drawings,
    "/docs/themes/": many("themes"),
    "/docs/fonts/": fonts,
    "/docs/variables/": counts.variables,
    "/docs/helpers/": helpers,
  };
  // Most of what this page holds isn't what people call a theme: presets, modes and shadows.
  const names: Readonly<Record<string, string>> = { "/docs/themes/": "Themes and styles" };
  return ownPages.flatMap(({ path, title, soon }) => {
    const number = numbers[path];
    return number && !soon ? [[afterDocs(path), names[path] ?? title, number] as const] : [];
  });
}

/**
 * What the sidebar and the menu list: the guides, the pages with all pieces of a kind, and each
 * category of drawn pieces with its pages. Templates, sections, themes, fonts and icons are a page each:
 * nobody finds one of hundreds in a column.
 */
export const navList: PageWriter = (all) => {
  const items = all.filter(hasPage);
  const listed = all.filter(isListed);
  const groups = Object.entries(categories).flatMap(([id, title]) => {
    if (!hasWords(id)) return [];
    const inside = listed.filter(({ category }) => category === id);
    // All pieces of a category stand in one folder.
    const folder = inside[0] && kinds[inside[0].kind].page;
    if (!folder) return [];
    const group: PackedCategory = [
      id,
      title,
      [afterDocs(categoryPath(id)), allOf(id, inside.length)],
      folder,
      inside.map((item) => (item.title === titleOfId(item.id) ? item.id : [item.id, item.title])),
    ];
    return [JSON.stringify(group)];
  });
  const guides = ownPages
    .filter(({ group, soon }) => group === "guides" && !soon)
    .map(({ path, title }) => JSON.stringify([afterDocs(path), title]));
  const doors = doorsOf(items, all.filter(isHelper).flatMap(functionsOf).length).map((door) =>
    JSON.stringify(door),
  );
  return new Map([
    [
      "generated/nav.ts",
      `${HEAD}import { type NavCategory, type NavDoor, type NavPage, unpack } from "../site/nav";

export const guides: readonly NavPage[] = [${guides.join(", ")}];

export const doors: readonly NavDoor[] = [${doors.join(", ")}];

export const nav: readonly NavCategory[] = unpack([${groups.map((group) => `\n  ${group},`).join("")}
]);
`,
    ],
  ]);
};
