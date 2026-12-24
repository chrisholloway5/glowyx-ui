/**
 * Checks what the pieces' own files weigh, against size-budgets.ts. Run
 * `node scripts/package/size.ts <id>…`, or with no id for every piece. It reads the sources, so it
 * needs no build. Each problem is a line on stdout, `<path>: <problem>`; the sizes go to stderr.
 */
import { gzipSync } from "node:zlib";
import { minifySync, transformWithOxc } from "vite";
import { type Library, loadLibrary, sourcesOf } from "../items/library.ts";
import { ENTRIES } from "../items/load.ts";
import { limits } from "./size-budgets.ts";

/** The gzipped bytes of a source file, minified, with its imports as they are. */
export async function ownSize(path: string, text: string): Promise<number> {
  const { code } = await transformWithOxc(text, path, { jsx: { runtime: "automatic" } });
  return gzipSync(minifySync(path, code, { module: true }).code).length;
}

/** The sizes of these pieces, or of all, as lines to read, and a line for each that is over its limit. */
export async function checkSizes(
  library: Library,
  ids: readonly string[] = library.items.map(({ id }) => id),
): Promise<{ sizes: string[]; problems: string[] }> {
  const sizes: string[] = [];
  const problems: string[] = [];
  for (const id of ids) {
    const item = library.items.find((one) => one.id === id);
    if (!item) {
      problems.push(`${ENTRIES}/${id}.ts: isn't there`);
      continue;
    }
    const usual = item.kind in limits ? limits[item.kind as keyof typeof limits] : undefined;
    if (usual === undefined) {
      sizes.push(`${id}: a ${item.kind}, which the package doesn't hold as code`);
      continue;
    }
    const own = "size" in item ? item.size : undefined;
    const entry = `${ENTRIES}/${id}.ts`;
    if (own && own.limit <= usual)
      problems.push(
        `${entry}: its size limit is no more than the ${usual} B of every ${item.kind}`,
      );
    const [path] = sourcesOf(library, id);
    if (!path) {
      problems.push(`${entry}: has no file in packages/ui/src`);
      continue;
    }
    const size = await ownSize(path, library.read(path));
    const limit = own?.limit ?? usual;
    sizes.push(`${id}: ${size} B gzipped of ${limit}`);
    if (size > limit) problems.push(`${path}: is ${size} B gzipped, over its limit of ${limit} B`);
  }
  return { sizes, problems };
}

if (import.meta.main) {
  const ids = process.argv.slice(2);
  const { sizes, problems } = await checkSizes(
    await loadLibrary(),
    ids.length > 0 ? ids : undefined,
  );
  for (const line of sizes) console.error(line);
  for (const line of problems) console.log(line);
  if (problems.length > 0) process.exitCode = 1;
}
