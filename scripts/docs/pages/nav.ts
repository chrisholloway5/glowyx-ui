import { categories, hasPage, itemHref, kinds } from "../../../apps/docs/src/content/kinds.ts";
import { ownPages } from "../../../apps/docs/src/content/pages.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** The address of a page after /docs/, and its name. */
const row = ({ path, title }: { path: string; title: string }) =>
  JSON.stringify([path.replace("/docs/", ""), title]);

/** What the sidebar lists: the guides, the pages with all pieces of a kind, and each category with its pages. */
export const navList: PageWriter = (all) => {
  const items = all.filter(hasPage);
  const groups = Object.entries(categories).flatMap(([id, title]) => {
    const pages = items
      .filter((item) => item.category === id)
      .map((item) => [itemHref(item).replace("/docs/", ""), item.title]);
    return pages.length > 0 ? [JSON.stringify({ id, title, pages })] : [];
  });
  const folders = new Set(items.map(({ kind }) => `/docs/${kinds[kind].page}/`));
  const there = ownPages.filter(({ soon }) => !soon);
  const guides = there.filter(({ group }) => group === "guides").map(row);
  const overviews = there.filter(({ path }) => folders.has(path)).map(row);
  return new Map([
    [
      "generated/nav.ts",
      `${HEAD}import type { NavCategory, NavPage } from "../site/nav";

export const guides: readonly NavPage[] = [${guides.join(", ")}];

export const overviews: readonly NavPage[] = [${overviews.join(", ")}];

export const nav: readonly NavCategory[] = [
  ${groups.join(",\n  ")},
];
`,
    ],
  ]);
};
