/**
 * Writes the files that the docs site fetches or links to into apps/docs/public: code, search, themes,
 * icons, fonts, sitemap, llms.txt and Markdown twins. It runs before a build, after the registry's,
 * whose files some writers read. What it writes is said by the files in assets/.
 *   node scripts/docs/write-assets.ts [<id>…]     with ids, only what the pages of these pieces need
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { loadItems, repo } from "../items/load.ts";
import { assetWriters } from "./assets/index.ts";
import type { AssetWriter } from "./pages/types.ts";
import { clearFiles, putFiles, together } from "./write-files.ts";

/** Folders of public/ with a script of their own: the registry, the pictures and the share images. */
const OTHERS = /^(?:r|pictures|share)\//;

export interface AssetOptions {
  /** Only what these pieces need. Nothing is removed then. */
  only?: ReadonlySet<string>;
  folder?: string;
  writers?: Readonly<Record<string, AssetWriter>>;
}

/** Writes what changed and removes what no writer gives any more. Gives the number of each. */
export async function writeAssets(
  all: readonly Item[],
  {
    only,
    folder = join(repo, "apps", "docs", "public"),
    writers = assetWriters,
  }: AssetOptions = {},
) {
  const files = together(
    await Promise.all(
      Object.entries(writers).map(
        async ([name, write]) => [`assets/${name}.ts`, await write(all, only)] as const,
      ),
    ),
    (path) => !OTHERS.test(path) && !path.startsWith("/") && !path.includes(".."),
  );
  const written = putFiles(files, folder);
  const removed = only ? 0 : clearFiles(files, folder, "", (path) => OTHERS.test(path));
  return { written, removed, files: files.size };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const ids = process.argv.slice(2);
  const items = await loadItems();
  const { written, removed, files } = await writeAssets(
    items,
    ids.length > 0 ? { only: new Set(ids) } : {},
  );
  console.log(`docs assets: ${files} files, ${written} written, ${removed} removed`);
}
