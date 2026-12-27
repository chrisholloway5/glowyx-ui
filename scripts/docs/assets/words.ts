import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { hasPage, itemHref } from "../../../apps/docs/src/content/kinds.ts";
import {
  type FiledWords,
  type PieceWords,
  WORDS,
  type WordFile,
} from "../../../apps/docs/src/content/words.ts";
import { repo } from "../../items/load.ts";
import type { AssetWriter } from "../pages/types.ts";

/** words.json, from the list that scripts/docs/pages/words.ts has just written: to read the source takes long. */
export const wordFile: AssetWriter = async (all, only) => {
  if (only) return new Map();
  const path = join(repo, "apps/docs/src/generated/words.ts");
  const { pieces }: { pieces: readonly PieceWords[] } = await import(pathToFileURL(path).href);
  const paged = new Map(all.filter(hasPage).map((item) => [item.id, item]));
  const filed = pieces.map(({ id, title, words }): [string, FiledWords] => {
    const item = paged.get(id);
    return [id, { title, ...(item && { category: item.category, page: itemHref(item) }), words }];
  });
  const file: WordFile = Object.fromEntries(filed);
  return new Map([[WORDS.slice(1), `${JSON.stringify(file, null, 1)}\n`]]);
};
