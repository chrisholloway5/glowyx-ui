/** Which pieces a whole template is made of, so that a change to one of them is tried in it too. */
import type { TemplateItem } from "../../apps/docs/src/content/item.ts";
import { type Library, publicNames, stemOf } from "../items/library.ts";
import { filesIn, folderOf, sectionsOf } from "./files.ts";

/**
 * The ids of its sections, of the fonts and the code that sync writes its look from, and of all that its own
 * files take from glowyx-ui.
 */
export function usesOf(library: Library): (item: TemplateItem) => Set<string> {
  const homes = new Map(publicNames(library).map(({ name, path }) => [name, stemOf(path)]));
  return (item) => {
    const pairing = library.byId.get(item.look.pairing);
    const paired = pairing?.kind === "font" ? Object.values(pairing.pairing ?? {}) : [];
    const uses = new Set([
      ...sectionsOf(item),
      item.look.pairing,
      ...paired,
      "font-fallbacks",
      ...(item.libs ?? []),
    ]);
    for (const path of filesIn(library.root, folderOf(item.id))) {
      if (!/\.tsx?$/.test(path)) continue;
      for (const { from, names } of library.facts(path).imports) {
        if (from !== "glowyx-ui") continue;
        for (const name of names) {
          const id = homes.get(name);
          if (id !== undefined) uses.add(id);
        }
      }
    }
    return uses;
  };
}
