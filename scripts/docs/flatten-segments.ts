/**
 * Works around a Next.js static export bug on Windows. The export names each prefetch segment
 * file by replacing "/" in its segment path with ".", but on Windows the path it starts from
 * uses "\", so `__next.docs.getting-started.__PAGE__.txt` lands as the nested folders
 * `__next.docs/getting-started/__PAGE__.txt` and the router's prefetch gets a 404. Builds on
 * Linux and macOS produce flat names already, and there this finds nothing to do.
 */
import { readdir, rename, rm } from "node:fs/promises";
import { join, relative, sep } from "node:path";

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? filesUnder(path) : Promise.resolve([path]);
    }),
  );
  return nested.flat();
}

/** Renames every file inside a `__next.*` folder under `outDir` to its dotted name. Returns how many moved. */
export async function flattenSegmentDirs(outDir: string): Promise<number> {
  let moved = 0;
  for (const entry of await readdir(outDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(outDir, entry.name);
    if (!entry.name.startsWith("__next.")) {
      moved += await flattenSegmentDirs(dir);
      continue;
    }
    for (const file of await filesUnder(dir)) {
      const dotted = [entry.name, ...relative(dir, file).split(sep)].join(".");
      await rename(file, join(outDir, dotted));
      moved += 1;
    }
    await rm(dir, { recursive: true });
  }
  return moved;
}
