/**
 * What each piece's own code weighs, minified and gzipped, for the line of facts on its page:
 *   node scripts/docs/sizes.ts [<id>…]
 */
import { type Library, loadLibrary, sourcesOf } from "../items/library.ts";
import { ownSize } from "../package/size.ts";
import { type Kept, keptIn } from "./kept.ts";

/** The bytes of each of these pieces that has a file in the package, by id. */
export async function ownSizes(
  library: Library,
  ids: Iterable<string>,
  kept: Kept,
): Promise<Record<string, number>> {
  const sizes: Record<string, number> = {};
  for (const id of ids) {
    const [path] = sourcesOf(library, id);
    if (!path) continue;
    const text = library.read(path);
    // The path says how to read the file, .ts or .tsx.
    sizes[id] = Number(
      await kept.of(`size 1 ${path}`, text, async () => `${await ownSize(path, text)}`),
    );
  }
  return sizes;
}

if (import.meta.main) {
  const library = await loadLibrary();
  const ids = process.argv.slice(2);
  const sizes = await ownSizes(library, ids.length > 0 ? ids : library.byId.keys(), keptIn());
  for (const [id, size] of Object.entries(sizes)) console.log(`${id}: ${size} B`);
}
