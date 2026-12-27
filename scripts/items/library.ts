/** The pieces and their files, as every script that makes or checks a list sees them. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { ENTRIES, loadItems, repo } from "./load.ts";
import { type ModuleFacts, readModule } from "./modules.ts";

export const SOURCES = "packages/ui/src";
export const BLOCKS = "apps/docs/src/blocks";

/** The folders of `SOURCES` in which every file is a piece's own. */
export const FOLDERS = [
  "components/charts",
  "components/effects",
  "components/icons",
  "components/ui",
  "hooks",
  "lib",
] as const;

const isTest = (file: string) => /\.test\.tsx?$/.test(file);

export interface Library {
  /** The folder of the repository. */
  root: string;
  /** Every entry, in the order of the lists. */
  items: readonly Item[];
  byId: ReadonlyMap<string, Item>;
  /** Every source file but tests, from the root of the repository, by path. */
  sources: readonly string[];
  /** The files of a folder, from the root of the repository, by path. None when there is no folder. */
  files(folder: string): string[];
  read(path: string): string;
  /** What a source file exports and imports. */
  facts(path: string): ModuleFacts;
}

export async function loadLibrary(root = repo): Promise<Library> {
  const items = await loadItems(join(root, ENTRIES));
  const known = new Map<string, ModuleFacts>();
  const read = (path: string) => readFileSync(join(root, path), "utf8");
  const files = (folder: string) =>
    existsSync(join(root, folder))
      ? readdirSync(join(root, folder), { withFileTypes: true, recursive: true })
          .filter((entry) => entry.isFile())
          .map((entry) => join(entry.parentPath, entry.name).slice(join(root).length))
          .map((path) => path.replaceAll("\\", "/").replace(/^\//, ""))
          .sort(byPath)
      : [];
  return {
    root,
    items,
    byId: new Map(items.map((item) => [item.id, item])),
    sources: [`${SOURCES}/components`, `${SOURCES}/hooks`, `${SOURCES}/lib`]
      .flatMap(files)
      .filter((path) => /\.tsx?$/.test(path) && !isTest(path)),
    files,
    read,
    facts(path) {
      const facts = known.get(path) ?? readModule(path, read(path));
      known.set(path, facts);
      return facts;
    },
  };
}

/** By code point, which is the same on every machine. */
export function byPath(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** The name of a file without its folder and its ending. */
export const stemOf = (path: string) => posix.basename(path).replace(/\.tsx?$/, "");

/** A source file as the lists name it: from packages/ui/src, without its ending. */
export const moduleOf = (path: string) => path.slice(SOURCES.length + 1).replace(/\.tsx?$/, "");

/** Where in packages/ui/src the file of a piece is. More than one is a mistake, and so is none. */
export function sourcesOf({ sources }: Library, id: string): string[] {
  return sources.filter((path) => stemOf(path) === id);
}

/** The files of a block that ship: its component first, then by path. */
export function blockFiles(library: Library, id: string): string[] {
  const main = `${BLOCKS}/${id}/${id}.tsx`;
  const files = library.files(`${BLOCKS}/${id}`).filter((path) => !isTest(path));
  return files.sort((a, b) => Number(b === main) - Number(a === main));
}

/** The file that a relative import means, or `undefined` when there is none. */
export function resolveImport(library: Library, from: string, path: string): string | undefined {
  const target = posix.join(posix.dirname(path), from).replace(/\.js$/, "");
  const wanted = [`${target}.tsx`, `${target}.ts`, `${target}/index.ts`, `${target}/index.tsx`];
  return wanted.find((file) => existsSync(join(library.root, file)));
}

/** A name that glowyx-ui exports, and the source file that the barrel takes it from. */
export interface PublicName {
  name: string;
  type: boolean;
  path: string;
  /** Whether it has only its piece's own path, `glowyx-ui/<id>`, and isn't in the barrel. */
  apart: boolean;
}

/** Whether a piece stands on packages that not every app has. */
export const standsApart = (item: Item | undefined): boolean =>
  item?.kind === "component" && item.ownPackages !== undefined;

/**
 * Every name that people can import. A piece's file gives all that it exports, but for a name that a
 * shared file lists: that comes from the shared file.
 */
export function publicNames(library: Library): PublicName[] {
  const shared = new Set(
    library.items.flatMap((item) => (item.kind === "lib" ? (item.exports ?? []) : [])),
  );
  return library.sources.flatMap((path) => {
    const item = library.byId.get(stemOf(path));
    if (!item) return [];
    const own = item.kind === "lib" ? new Set(item.exports) : undefined;
    return library
      .facts(path)
      .exports.filter(({ name }) => (own ? own.has(name) : !shared.has(name)))
      .map((each) => ({ ...each, path, apart: standsApart(item) }));
  });
}

/**
 * Gives a function that names every file of packages/ui/src that a piece needs, as the lists name
 * them: its own first, then by path. It needs what its files import, what its entry names under
 * `needs`, and what those need. A block's own files aren't in packages/ui/src, so its list starts
 * with what they import. A theme and a font have none.
 */
export function neededFiles(library: Library): (id: string) => string[] {
  const homes = new Map(publicNames(library).map(({ name, path }) => [name, path]));
  return (id) => {
    const files = new Set<string>();
    const pieces = new Set<string>();
    const addPiece = (id: string) => {
      if (pieces.has(id)) return;
      pieces.add(id);
      const item = library.byId.get(id);
      if (!item) return;
      const own = item.kind === "block" ? blockFiles(library, id) : sourcesOf(library, id);
      for (const path of own) addFile(path);
      for (const other of item.needs ?? []) addPiece(other);
    };
    const addFile = (path: string | undefined) => {
      if (!path || files.has(path)) return;
      files.add(path);
      // Another piece's file brings what that piece needs beside it.
      if (path.startsWith(`${SOURCES}/`)) addPiece(stemOf(path));
      for (const { from, names } of library.facts(path).imports) {
        if (from.startsWith(".")) addFile(resolveImport(library, from, path));
        if (/^glowyx-ui(\/|$)/.test(from)) for (const name of names) addFile(homes.get(name));
      }
    };
    if (!library.byId.has(id)) throw new Error(`no piece is called "${id}"`);
    addPiece(id);
    const own = (path: string) => Number(posix.basename(path) === id);
    return [...files]
      .filter((path) => path.startsWith(`${SOURCES}/`))
      .map(moduleOf)
      .sort((a, b) => own(b) - own(a) || byPath(a, b));
  };
}
