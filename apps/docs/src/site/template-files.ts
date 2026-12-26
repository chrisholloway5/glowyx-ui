/** What a whole template is made of, from its folder. For server files. */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { DrawnItem, Item, TemplateItem } from "../content/item.ts";
import { isDrawn } from "../content/kinds.ts";
import { readRepo, repoRoot } from "../content/repo.ts";
import { items } from "../lists/items.ts";
import { importedBy } from "./block-pieces";

/** The code of its files. A build or an installation in its folder leaves others there, which aren't its own. */
function codeOf(id: string): { code: string }[] {
  const read = (folder: string): { code: string }[] =>
    readdirSync(join(repoRoot(), folder), { withFileTypes: true }).flatMap((entry) => {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory()) {
        return /^(?:\..*|node_modules|out)$/.test(entry.name) ? [] : read(path);
      }
      return /\.tsx?$/.test(entry.name) ? [{ code: readRepo(path) }] : [];
    });
  return read(`templates/${id}`);
}

/** The components, charts, effects and icons that its files import, by title. */
export const drawnIn = (id: string): DrawnItem[] => importedBy(codeOf(id)).filter(isDrawn);

/** Its sections, each once, as they are met from page to page. */
export const sectionIdsOf = ({ pages }: Pick<TemplateItem, "pages">): string[] => [
  ...new Set(pages.flatMap(({ sections }) => [...sections])),
];

/** The fonts of its look: the pairing, and each family in it once. */
export function fontsOf({ look }: Pick<TemplateItem, "look">, all: readonly Item[] = items) {
  const fonts = all.filter((item) => item.kind === "font");
  const pairing = fonts.find(({ id }) => id === look.pairing);
  const ids = new Set(Object.values(pairing?.pairing ?? {}));
  return { pairing, families: fonts.filter(({ id }) => ids.has(id)) };
}
