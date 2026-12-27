import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { type PieceWords, WORDS } from "../../../apps/docs/src/content/words.ts";
import { repo } from "../../items/load.ts";
import type { AssetWriter } from "../pages/types.ts";

/** words.json, from the list that scripts/docs/pages/words.ts has just written: to read the source takes long. */
export const wordFile: AssetWriter = async (_, only) => {
  if (only) return new Map();
  const path = join(repo, "apps/docs/src/generated/words.ts");
  const { pieces }: { pieces: readonly PieceWords[] } = await import(pathToFileURL(path).href);
  const byId = Object.fromEntries(pieces.map(({ id, words }) => [id, words]));
  return new Map([[WORDS.slice(1), `${JSON.stringify(byId, null, 2)}\n`]]);
};
