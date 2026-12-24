import { hasWords } from "../../../apps/docs/src/content/category-words.ts";
import { categories, hasPage, isDrawn } from "../../../apps/docs/src/content/kinds.ts";
import { docsPage, quote, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

const written = (path: string, [name, file]: [string, string], page: string): [string, string] => [
  docsPage(path),
  route({ path: `/docs/${path}/`, imports: [templateImport(name, file)], page }),
];

const categoryPage = (path: string, id: string) =>
  written(path, ["CategoryPage", "category-page"], `<CategoryPage category=${quote(id)} />`);

/** The lists of all components and of all hooks, and a page for each category of drawn pieces. */
export const overviewPages: PageWriter = (all) => {
  const items = all.filter(hasPage);
  const drawn = items.filter(isDrawn);
  const filled = Object.keys(categories).filter(
    (id) => hasWords(id) && drawn.some(({ category }) => category === id),
  );
  return new Map([
    ...(drawn.length > 0
      ? [written("components", ["AllComponents", "all-components"], "<AllComponents />")]
      : []),
    ...filled.map((id) => categoryPage(`categories/${id}`, id)),
    ...(items.some(({ kind }) => kind === "hook") ? [categoryPage("hooks", "hooks")] : []),
  ]);
};
