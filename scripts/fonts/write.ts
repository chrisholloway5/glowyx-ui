/**
 * Writes the data of Font List and Font Fallbacks from the fonts' entries: `node scripts/fonts/write.ts`.
 * Run it after adding a font or changing what its entry says; data.test.ts fails until somebody does.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadItems, repo } from "../items/load.ts";
import { dataOf } from "./data.ts";

/** Everything up to the end of the line that says who writes the rest. */
export const handWritten = /^[\s\S]*\/\/ Written by `node scripts\/fonts\/write\.ts`.*\n/;

export const fileOf = (id: string) => join(repo, "packages/ui/src/lib", `${id}.ts`);

if (import.meta.main) {
  for (const [id, data] of Object.entries(dataOf(await loadItems()))) {
    const [own] = handWritten.exec(readFileSync(fileOf(id), "utf8")) ?? [];
    if (!own) throw new Error(`${fileOf(id)} has lost its line "Written by …".`);
    writeFileSync(fileOf(id), own + data);
  }
}
