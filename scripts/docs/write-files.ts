/** How the writers' files get to where they belong. */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";

export type Files = ReadonlyMap<string, string | Uint8Array>;

/** The files of all writers in one map. Two that write the same file, or one outside its place, stop the run. */
export function together<T extends string | Uint8Array>(
  written: Iterable<readonly [writer: string, files: ReadonlyMap<string, T>]>,
  allowed: (path: string) => boolean,
): Map<string, T> {
  const all = new Map<string, T>();
  const owner = new Map<string, string>();
  for (const [writer, files] of written) {
    for (const [path, content] of files) {
      const other = owner.get(path);
      if (other) throw new Error(`${other} and ${writer} both write ${path}`);
      if (!allowed(path)) throw new Error(`${writer} writes ${path}, which Git would take in`);
      owner.set(path, writer);
      all.set(path, content);
    }
  }
  return all;
}

/** Whether the file holds this already. One that isn't there holds nothing. */
function sameAs(path: string, content: string | Uint8Array): boolean {
  try {
    return readFileSync(path).equals(Buffer.from(content as Uint8Array));
  } catch {
    return false;
  }
}

/** Writes what changed. A file that stays as it is keeps its date, so a running `next dev` doesn't compile it again. */
export function putFiles(files: Files, folder: string): number {
  let written = 0;
  for (const [name, content] of files) {
    const path = join(folder, name);
    if (sameAs(path, content)) continue;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
    written += 1;
  }
  return written;
}

/** Removes the files under `root` that aren't in `files`, and the folders this leaves empty. Both paths are from `folder`. */
export function clearFiles(
  files: Files,
  folder: string,
  root: string,
  keep: (path: string) => boolean = () => false,
): number {
  if (!existsSync(join(folder, root))) return 0;
  let removed = 0;
  const entries = readdirSync(join(folder, root), { recursive: true, withFileTypes: true });
  for (const entry of entries.filter((each) => each.isFile())) {
    const path = join(entry.parentPath, entry.name);
    const name = relative(folder, path).replaceAll("\\", "/");
    if (files.has(name) || keep(name)) continue;
    rmSync(path);
    removed += 1;
    let above = dirname(path);
    while (above !== folder && readdirSync(above).length === 0) {
      rmdirSync(above);
      above = dirname(above);
    }
  }
  return removed;
}
