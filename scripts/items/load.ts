/** Reads the entries in apps/docs/src/content/items, for the scripts that make or check something from them. */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { categories, inOrder, kinds } from "../../apps/docs/src/content/kinds.ts";

export const repo = join(import.meta.dirname, "..", "..");

/** The entries' folder, from the root of the repository. */
export const ENTRIES = "apps/docs/src/content/items";

/**
 * Every entry, in the order of every list. Throws with one line for each file that isn't an entry or
 * whose id isn't its name. What else has to hold is checked by those who need it.
 */
export async function loadItems(folder = join(repo, ENTRIES)): Promise<Item[]> {
  const files = readdirSync(folder).filter((name) => name.endsWith(".ts"));
  const problems: string[] = [];
  const items = await Promise.all(
    files.map(async (file) => {
      const say = (what: string) => {
        problems.push(`${ENTRIES}/${file}: ${what}`);
        return [];
      };
      try {
        const module = (await import(pathToFileURL(join(folder, file)).href)) as { default?: Item };
        const item = module.default;
        if (!item || !(item.kind in kinds)) return say("has no entry as its default export");
        if (`${item.id}.ts` !== file) return say(`its id is "${item.id}", which isn't its name`);
        if (!item.title || !item.description) return say("has no title or no description");
        if (item.kind !== "lib" && !(item.category in categories)) {
          return say(`its category is "${item.category}", and there is none by that name`);
        }
        return [item];
      } catch (error) {
        return say(error instanceof Error ? (error.message.split("\n")[0] ?? "") : String(error));
      }
    }),
  );
  if (problems.length > 0) throw new Error(problems.sort().join("\n"));
  return items.flat().sort(inOrder);
}

/**
 * The file a piece is written in, from the root of the repository. A block's is its component. A font
 * has none, and of shared code only the file system knows the folder: `undefined` for both.
 */
export function sourceOf({ kind, id }: Pick<Item, "kind" | "id">): string | undefined {
  if (kind === "block") return `apps/docs/src/blocks/${id}/${id}.tsx`;
  // The default theme is what the package starts from.
  if (kind === "theme" && id === "theme") return "packages/ui/src/styles/tokens.css";
  const { source } = kinds[kind];
  return source && `packages/ui/src/${source.folder}/${id}${source.extension}`;
}
