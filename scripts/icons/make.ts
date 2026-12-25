/** What becomes of a drawing: its paths in every style, and what its file says about it. */
import { join } from "node:path";
import { drawingIds, iconsFolder, readDrawing } from "./drawing.ts";
import { hashesOf, hashOfScript, Kept, notesFile } from "./kept.ts";
import { forEach } from "./pool.ts";
import { type Art, art, type Style, styles } from "./styles.ts";

export interface Made {
  id: string;
  title: string;
  category: string;
  tags: readonly string[];
  mirror?: true;
  /** What is wrong with the file. Then there are no paths. */
  problems: readonly string[];
  arts: ReadonlyMap<Style, Art>;
}

/** Works out one drawing. pool.ts calls it by its name. */
export function make(id: string, folder = iconsFolder): Made {
  const { title, category, tags, mirror, problems, ...one } = readDrawing(id, folder);
  return {
    id,
    title,
    category,
    tags,
    ...(mirror && { mirror }),
    problems,
    arts: new Map(problems.length > 0 ? [] : styles.map((style) => [style, art(one, style)])),
  };
}

/** Works out some or all drawings, but for those that are kept and haven't changed since. */
export async function makeAll(
  ids: readonly string[] = drawingIds(),
  folder = iconsFolder,
  keptIn?: string,
): Promise<Made[]> {
  const script = hashOfScript(join(import.meta.dirname, "make.ts"));
  const kept = new Kept<Made>("icons-made", script, keptIn);
  const hashes = hashesOf(ids, folder, folder === iconsFolder ? notesFile : undefined);
  const known = (id: string) => kept.get(id, hashes.get(id) as string);
  const fresh = ids.filter((id) => !known(id));
  const found = await forEach(new URL(import.meta.url), make, fresh, folder);
  fresh.forEach((id, at) => {
    kept.set(id, hashes.get(id) as string, found[at] as Made);
  });
  kept.save();
  return ids.map((id) => known(id) as Made);
}
