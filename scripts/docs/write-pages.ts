/**
 * Writes what the docs site is made of besides the files in Git: a route for every piece into
 * apps/docs/src/app, and lists and panels into apps/docs/src/generated. `npm run dev`, `build` and
 * `typecheck` in apps/docs run it first, and so do the docs' tests. Git ignores what it writes.
 * What it writes is said by the files in pages/, one for each part of the site.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { loadItems, repo } from "../items/load.ts";
import { pageWriters } from "./pages/index.ts";
import type { PageWriter } from "./pages/types.ts";
import { clearFiles, putFiles, together } from "./write-files.ts";

const GENERATED = "generated";
/** Comes from scripts/docs/write-looks.ts, which needs the built package. */
export const LOOKS = "generated/looks.css";
/** A route group that holds nothing but written files. */
const GROUP = "(pieces)";

/** Every file to write, by its path in apps/docs/src. */
export function generatedFiles(
  all: readonly Item[],
  writers: Readonly<Record<string, PageWriter>> = pageWriters,
): Map<string, string> {
  return together(
    Object.entries(writers).map(([name, write]) => [`pages/${name}.ts`, write(all)] as const),
    (path) => /^app\/.*\(pieces\)\/.|^generated\/(?!.*\.d\.ts$)./.test(path),
  );
}

/** The route groups under apps/docs/src/app that are filled here. */
function groupsIn(src: string, folder = "app"): string[] {
  let entries: ReturnType<typeof list>;
  try {
    entries = list(join(src, folder));
  } catch {
    return [];
  }
  return entries.flatMap((name) =>
    name === GROUP ? [`${folder}/${name}`] : groupsIn(src, `${folder}/${name}`),
  );
}
const list = (folder: string) =>
  readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name);

/** Writes what changed and removes what no writer gives any more. Gives the number of each. */
export function writePages(all: readonly Item[], src = join(repo, "apps", "docs", "src")) {
  const files = generatedFiles(all);
  const written = putFiles(files, src);
  let removed = 0;
  for (const root of groupsIn(src)) removed += clearFiles(files, src, root);
  // A .d.ts there is in Git: it stands in for a list until this has run once.
  removed += clearFiles(files, src, GENERATED, (path) => path.endsWith(".d.ts") || path === LOOKS);
  return { written, removed, pages: files.size };
}

/** Vitest calls this before the docs' tests, some of which read the lists. */
export async function setup(): Promise<void> {
  writePages(await loadItems());
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { written, removed } = writePages(await loadItems());
  console.log(`docs pages: ${written} written, ${removed} removed`);
}
