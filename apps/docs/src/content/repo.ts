import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

let root: string | undefined;

/** The first folder from the working folder upwards that has registry.json: a build and a test start in different ones. */
export function repoRoot(): string {
  if (root) return root;
  let folder = process.cwd();
  while (!existsSync(join(folder, "registry.json"))) {
    if (dirname(folder) === folder) throw new Error(`No registry.json above ${process.cwd()}`);
    folder = dirname(folder);
  }
  root = folder;
  return root;
}

/** A file of the repository, by its path from the root. */
export const readRepo = (path: string): string => readFileSync(join(repoRoot(), path), "utf8");

/** A file of the package, by its path from packages/ui/src without an ending: .ts, or .tsx where it draws something. */
export function readPackage(path: string): string {
  const file = `packages/ui/src/${path}.ts`;
  return readRepo(existsSync(join(repoRoot(), file)) ? file : `${file}x`);
}
