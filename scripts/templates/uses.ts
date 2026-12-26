/** Which pieces a whole template is made of, so that a change to one of them is tried in it too. */
import type { TemplateItem } from "../../apps/docs/src/content/item.ts";
import { type Library, publicNames, stemOf } from "../items/library.ts";
import { filesIn, folderOf, sectionsOf } from "./files.ts";

/** The ids of its sections, and of all that its own files take from glowyx-ui. */
export function usesOf(library: Library): (item: TemplateItem) => Set<string> {
  const homes = new Map(publicNames(library).map(({ name, path }) => [name, stemOf(path)]));
  return (item) => {
    const uses = new Set(sectionsOf(item));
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
