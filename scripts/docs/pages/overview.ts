import { hasWords } from "../../../apps/docs/src/content/category-words.ts";
import type { DrawnItem } from "../../../apps/docs/src/content/item.ts";
import { categories, hasPage, isDrawn } from "../../../apps/docs/src/content/kinds.ts";
import { plays } from "../../../apps/docs/src/content/plays.ts";
import { exampleOf } from "../pictures/shots.ts";
import { docsPage, HEAD, quote, route, templateImport } from "./route.ts";
import type { PageWriter } from "./types.ts";

const written = (path: string, [name, file]: [string, string], page: string): [string, string] => [
  docsPage(path),
  route({ path: `/docs/${path}/`, imports: [templateImport(name, file)], page }),
];

const categoryPage = (path: string, id: string) =>
  written(path, ["CategoryPage", "category-page"], `<CategoryPage category=${quote(id)} />`);

/** The example of each piece that plays when it is pointed at: the one that its picture shows. */
const scenes = (drawn: readonly DrawnItem[]): [string, string] => [
  "generated/plays.ts",
  `${HEAD}import type { ComponentType } from "react";

export const scenes: Readonly<
  Record<string, { load: () => Promise<{ default: ComponentType }>; fills: boolean }>
> = {
${drawn
  .filter(plays)
  .map((item) => {
    const load = `() => import(${quote(`../examples/${exampleOf(item)}`)})`;
    return `  ${quote(item.id)}: { load: ${load}, fills: ${item.category === "background-effects"} },\n`;
  })
  .join("")}};
`,
];

/** The lists of all components and of all hooks, what plays in them, and a page for each category of drawn pieces. */
export const overviewPages: PageWriter = (all) => {
  const items = all.filter(hasPage);
  const drawn = items.filter(isDrawn);
  const filled = Object.keys(categories).filter(
    (id) => hasWords(id) && drawn.some(({ category }) => category === id),
  );
  return new Map([
    scenes(drawn),
    ...(drawn.length > 0
      ? [written("components", ["AllComponents", "all-components"], "<AllComponents />")]
      : []),
    ...filled.map((id) => categoryPage(`categories/${id}`, id)),
    ...(items.some(({ kind }) => kind === "hook") ? [categoryPage("hooks", "hooks")] : []),
  ]);
};
