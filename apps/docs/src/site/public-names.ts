import type { Item } from "../content/item.ts";
import { items } from "../lists/items.ts";
import { hasItem, readItem } from "./registry-item";

const EXPORT = /^export (?:(?:(?:async )?function|const|type|interface) (\w+)|\{([^}]*)\})/gm;

/** The pieces a name is looked for in: first those with a page, so that `buttonVariants` leads to Button. */
const places = (["component", "chart", "effect", "icon", "hook", "lib"] as const).flatMap((kind) =>
  items.filter((item) => item.kind === kind),
);

/** The names that a file exports. */
export function exportedNames(code: string): string[] {
  return [...code.matchAll(EXPORT)].flatMap(([, declared, listed = ""]) =>
    (declared ?? listed)
      .split(",")
      .map((name) => name.trim().replace(/^type /, ""))
      .filter(Boolean),
  );
}

let exportedBy: Map<string, Item> | undefined;

/** The piece that exports `name`, as the registry's own files say. */
export function pieceWith(name: string): Item {
  if (!exportedBy) {
    exportedBy = new Map();
    // DirectionProvider only comes with the package, so it has no item.
    for (const item of places.filter(({ id }) => hasItem(id)))
      for (const { content } of readItem(item.id).files)
        for (const name of exportedNames(content))
          if (!exportedBy.has(name)) exportedBy.set(name, item);
  }
  const piece = exportedBy.get(name);
  if (!piece) throw new Error(`No piece in the registry exports "${name}"`);
  return piece;
}

/** The names that some code imports from a package. */
export function importedNames(code: string, from: string): string[] {
  return [...code.matchAll(/^import ([^"]*) from "([^"]+)";/gm)].flatMap(
    ([, names = "", source]) =>
      source === from
        ? names
            .replace(/^type |[{}]/g, "")
            .split(",")
            .map((name) => name.trim().replace(/^type | as .+$/g, ""))
            .filter(Boolean)
        : [],
  );
}
