import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { inGalleryOrder, ROWS, rowOf } from "../../../apps/docs/src/site/block-rows.ts";
import type { ScreenWidth } from "../../../apps/docs/src/site/block-screens.ts";
import { repo } from "../../items/load.ts";
import type { AssetWriter } from "../pages/types.ts";

type Pictures = Readonly<Record<string, readonly (ScreenWidth | null)[]>>;

/** Which pictures there are, as scripts/docs/pages/pictures.ts has just written it. None without it. */
async function readPictures(): Promise<Pictures> {
  const path = join(repo, "apps/docs/src/generated/pictures.ts");
  const list = await import(pathToFileURL(path).href).catch(() => undefined);
  return (list as { pictures: Pictures } | undefined)?.pictures ?? {};
}

/** templates.json: every template as the gallery knows it, fetched by whoever chooses among them. */
export const templateRows: AssetWriter = async (all) => {
  const templates = all.filter((item) => item.kind === "block");
  if (templates.length === 0) return new Map();
  const pictures = await readPictures();
  const rows = inGalleryOrder(templates).map((item) => rowOf(item, pictures[item.id]));
  return new Map([[ROWS, JSON.stringify(rows)]]);
};
