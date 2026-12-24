import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { copiedFiles } from "./copied-files";
import { readItem } from "./registry-item";

const src = () => join(process.cwd(), "src");

/** A block's files: its component, then the others by name. */
export function blockFiles(id: string): string[] {
  const main = `${id}.tsx`;
  const others = readdirSync(join(src(), "blocks", id)).filter(
    (name) => name !== main && !/\.test\.tsx?$/.test(name) && /\.(?:tsx?|css|json)$/.test(name),
  );
  return [main, ...others.sort()];
}

/** The path of an example's code, of a block's, and of a file as the CLI copies it. */
export const exampleCode = (name: string) => `examples/${name}.tsx`;
export const blockCode = (id: string, file: string) => `blocks/${id}/${file}`;
export const copiedCode = (path: string) => `copy/${path}`;

let files: Map<string, () => string> | undefined;

/** Every file whose code has a page, by its path there. */
export function codeFiles(): ReadonlyMap<string, () => string> {
  if (files) return files;
  const found = new Map<string, () => string>();
  const inSource = (path: string) => found.set(path, () => readFileSync(join(src(), path), "utf8"));
  for (const name of readdirSync(join(src(), "examples")))
    if (name.endsWith(".tsx")) inSource(`examples/${name}`);
  for (const entry of readdirSync(join(src(), "blocks"), { withFileTypes: true }))
    if (entry.isDirectory())
      for (const file of blockFiles(entry.name)) inSource(blockCode(entry.name, file));
  // The docs build writes the registry first (scripts/docs/build.ts).
  const registry = join(process.cwd(), "public", "r");
  for (const file of existsSync(registry) ? readdirSync(registry) : []) {
    if (!file.endsWith(".json") || file === "registry.json") continue;
    for (const [path, code] of copiedFiles(readItem(file.slice(0, -".json".length))))
      found.set(copiedCode(path), () => code);
  }
  files = found;
  return files;
}

/** A file's code, as its page has it. */
export function readCode(path: string): string {
  const read = codeFiles().get(path);
  if (!read) throw new Error(`No page has the code of "${path}"`);
  return read();
}
