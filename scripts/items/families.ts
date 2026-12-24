/**
 * Gives each template the family it stands under in the gallery, and its trades where they aren't its
 * family's: `node scripts/items/families.ts` writes both into the entries that lack them, and changes
 * nothing that an entry says already. families.json holds what is known of each template by its id;
 * apps/docs/src/content/families.ts holds the families themselves.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  type BlockFamily,
  blockFamilies,
  isFamily,
  isTrade,
  type Trade,
} from "../../apps/docs/src/content/families.ts";
import type { BlockItem } from "../../apps/docs/src/content/item.ts";
import { ENTRIES, loadItems, repo } from "./load.ts";

const FILE = "scripts/items/families.json";

export interface Known {
  families: ReadonlyMap<string, BlockFamily>;
  trades: ReadonlyMap<string, readonly Trade[]>;
}

/** What families.json says. Throws with a line for each name that content/families.ts doesn't have. */
export function readKnown(text = readFileSync(join(repo, FILE), "utf8")): Known {
  const { families, trades } = JSON.parse(text) as {
    families: Record<string, string>;
    trades: Record<string, string[]>;
  };
  const wrong = [
    ...Object.entries(families)
      .filter(([, family]) => !isFamily(family))
      .map(([id, family]) => `${FILE}: ${id}: there is no family "${family}"`),
    ...Object.entries(trades).flatMap(([id, names]) =>
      names
        .filter((name) => !isTrade(name))
        .map((name) => `${FILE}: ${id}: there is no trade "${name}"`),
    ),
  ];
  if (wrong.length > 0) throw new Error(wrong.join("\n"));
  return {
    families: new Map(Object.entries(families) as [string, BlockFamily][]),
    trades: new Map(Object.entries(trades) as [string, Trade[]][]),
  };
}

/** The lines of an entry that say what is known of a template, as they stand in its file. */
export function familyLines(id: string, { families, trades }: Known): string[] {
  const family = families.get(id);
  const own = trades.get(id);
  return [
    ...(family ? [`family: ${JSON.stringify(family)},`] : []),
    ...(own ? [`trades: [${own.map((trade) => JSON.stringify(trade)).join(", ")}],`] : []),
  ];
}

/** The text of an entry with what it lacks, after its category. `undefined` when there is nothing to add. */
export function withFamily(
  text: string,
  item: Pick<BlockItem, "id" | "family" | "trades">,
  known: Known,
): string | undefined {
  const lines = familyLines(item.id, known).filter(
    (line) => !(line.startsWith("family") ? item.family : item.trades),
  );
  if (lines.length === 0) return undefined;
  const added = lines.map((line) => `\n  ${line}`).join("");
  const changed = text.replace(/^ {2}category: "[^"]+",$/m, (line) => line + added);
  if (changed === text) throw new Error(`${ENTRIES}/${item.id}.ts: has no line for its category`);
  return changed;
}

/** What `npm run item` says about a template that the gallery can't place. */
export function familyNote(item: Pick<BlockItem, "id" | "family">): string | undefined {
  if (item.family) return undefined;
  return `${ENTRIES}/${item.id}.ts: has no family, so the gallery shows it under its category. One of ${blockFamilies.length} in content/families.ts`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const known = readKnown();
  let written = 0;
  for (const item of await loadItems()) {
    if (item.kind !== "block") continue;
    const path = join(repo, ENTRIES, `${item.id}.ts`);
    const changed = withFamily(readFileSync(path, "utf8"), item, known);
    if (changed) {
      writeFileSync(path, changed);
      written += 1;
    }
    const note = changed ? undefined : familyNote(item);
    if (note) console.log(note);
  }
  console.log(`families: ${written} written`);
}
