/**
 * Every list of the library, written from the pieces' own files. `npm run sync` writes them, and
 * `npm run sync -- --check` says which are out of date.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { type Library, loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import {
  blocksList,
  countsList,
  countsOf,
  examplesList,
  filesList,
  itemsList,
  variantsList,
} from "./docs-lists.ts";
import { fill, pageParts } from "./front-pages.ts";
import { barrel, packageExports, serverSafeList } from "./package-lists.ts";
import { problemsOf } from "./problems.ts";
import { registryItems } from "./registry-items.ts";

const FIRST_LINE = "// Written by `npm run sync` from the pieces' own files. Don't edit it.";

const MANIFEST = "packages/ui/package.json";
const REGISTRY = "registry.json";

/** The files that are lists from the first line to the last. */
const whole: Readonly<Record<string, (library: Library) => string>> = {
  "packages/ui/src/index.ts": barrel,
  "scripts/package/server-safe-list.ts": serverSafeList,
  "apps/docs/src/lists/items.ts": itemsList,
  "apps/docs/src/lists/examples.ts": examplesList,
  "apps/docs/src/lists/variants.ts": variantsList,
  "apps/docs/src/lists/blocks.ts": blocksList,
  "apps/docs/src/lists/files.ts": filesList,
  "apps/docs/src/lists/counts.ts": countsList,
};

/** Every file that sync writes, all of it or a part. */
export const written = [
  ...Object.keys(whole),
  MANIFEST,
  REGISTRY,
  ...Object.keys(pageParts({ items: [] })),
];

/** Something is wrong with the pieces: one line for each problem. */
export class Problems extends Error {}

/** The files as the linter wants them, all in one run of it: in a folder of their own, by its rules. */
function formatted(files: readonly (readonly [string, string])[]): [string, string][] {
  const folder = mkdtempSync(join(tmpdir(), "glowyx-sync-"));
  try {
    write(new Map(files), folder);
    const { vcs: _, ...rules } = JSON.parse(readFileSync(join(repo, "biome.json"), "utf8"));
    writeFileSync(join(folder, "biome.json"), JSON.stringify(rules));
    const biome = join(repo, "node_modules/@biomejs/biome/bin/biome");
    const paths = files.map(([path]) => path);
    const run = spawnSync(process.execPath, [biome, "check", "--write", ...paths], {
      cwd: folder,
      encoding: "utf8",
    });
    if (run.status !== 0) throw new Error(`Biome can't format the lists:\n${run.stderr}`);
    return paths.map((path) => [path, readFileSync(join(folder, path), "utf8")]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Another value for a key, in its place. */
function withKey(json: string, key: string, value: unknown): string {
  return JSON.stringify({ ...JSON.parse(json), [key]: value }, null, 2);
}

export interface Lists {
  /** Pieces with a page. */
  pieces: number;
  looks: number;
  /** The text of every written file, by path, for those that aren't up to date. */
  outOfDate: ReadonlyMap<string, string>;
}

/** Works out every list, and writes nothing. Throws `Problems` when a piece is wrong. */
export async function lists(root = repo): Promise<Lists> {
  let library: Library;
  try {
    library = await loadLibrary(root);
  } catch (error) {
    // Its message has a line for each file that isn't an entry.
    throw new Problems(error instanceof Error ? error.message : String(error));
  }
  const problems = problemsOf(library);
  const pages = Object.entries(pageParts(library)).map(([path, parts]) => {
    const page = fill(library.read(path), parts);
    problems.push(...page.problems.map((problem) => `${path}: ${problem}`));
    return [path, page.text] as const;
  });
  if (problems.length > 0) throw new Problems(problems.join("\n"));

  const code = [
    ...Object.entries(whole).map(
      ([path, make]) => [path, `${FIRST_LINE}\n\n${make(library)}\n`] as const,
    ),
    [MANIFEST, withKey(library.read(MANIFEST), "exports", packageExports(library))] as const,
    [REGISTRY, withKey(library.read(REGISTRY), "items", registryItems(library))] as const,
  ];
  const current = (path: string) =>
    existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : undefined;
  return {
    pieces: library.items.filter(({ kind }) => kind !== "lib").length,
    looks: countsOf(library).looks,
    outOfDate: new Map(
      [...formatted(code), ...pages].filter(([path, text]) => current(path) !== text),
    ),
  };
}

/** Writes what isn't up to date. */
export function write(outOfDate: Lists["outOfDate"], root = repo): void {
  for (const [path, text] of outOfDate) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}
