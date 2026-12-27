/**
 * Removes the files that Next.js writes for fetching a page in parts before its link is followed:
 * `__next._tree.txt` and `__next.docs.….__PAGE__.txt` beside each page. No link of the site fetches
 * ahead (site/site-link.tsx), nor does one of a live template (components/router-links.tsx there), and a
 * click asks for the page's index.txt alone, which holds the same once more. The parts were a sixth of the
 * site. On Windows they are folders instead of dotted names.
 */
import { readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";

async function weigh(path: string): Promise<{ files: number; bytes: number }> {
  const about = await stat(path);
  if (!about.isDirectory()) return { files: 1, bytes: about.size };
  return addUp((await readdir(path)).map((name) => weigh(join(path, name))));
}

async function addUp(parts: Promise<{ files: number; bytes: number }>[]) {
  let files = 0;
  let bytes = 0;
  for (const part of await Promise.all(parts)) {
    files += part.files;
    bytes += part.bytes;
  }
  return { files, bytes };
}

/** Removes them from every folder under `out`. Gives how many files went, and their bytes. */
export async function removeSegments(out: string): Promise<{ files: number; bytes: number }> {
  const entries = await readdir(out, { withFileTypes: true });
  return addUp(
    entries.map(async (entry) => {
      const path = join(out, entry.name);
      if (entry.name.startsWith("__next.")) {
        const weight = await weigh(path);
        await rm(path, { recursive: true });
        return weight;
      }
      // Next.js's own folder of scripts and styles holds none.
      if (entry.isDirectory() && entry.name !== "_next") return removeSegments(path);
      return { files: 0, bytes: 0 };
    }),
  );
}
