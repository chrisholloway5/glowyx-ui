/**
 * Every list of the library, written from the pieces' own files. `npm run sync` writes them, and
 * `npm run sync -- --check` says which are out of date.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Library, loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { isWritten, templateFiles, writtenFiles } from "../templates/files.ts";
import { componentGroups, loadGroups, tokenProblems } from "../theme/tokens.ts";
import { themeCss, themeOnlyCss, tokensCss } from "../theme/write-css.ts";
import { tokenSource } from "../theme/write-lists.ts";
import {
  blocksList,
  countsList,
  countsOf,
  examplesList,
  filesList,
  groupsList,
  itemsList,
  variantsList,
} from "./docs-lists.ts";
import { formatted } from "./files.ts";
import { fill, pageParts } from "./front-pages.ts";
import { barrel, packageExports, serverSafeList } from "./package-lists.ts";
import { Problems, problemsOf } from "./problems.ts";
import { registryItems } from "./registry-items.ts";
import {
  isRoadmapPage,
  READY,
  ROADMAP,
  readyList,
  roadmapFiles,
  roadmapPages,
  roadmapParts,
  WIKI_ROADMAP,
  wikiRoadmap,
} from "./roadmap.ts";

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
  "apps/docs/src/lists/groups.ts": groupsList,
  "packages/ui/src/lib/token-source.ts": tokenSource,
};

/** The same for CSS, where a comment of its own says who writes it: from the lists of variables alone. */
const sheets: Readonly<Record<string, (library: Library) => string>> = {
  "packages/ui/src/styles/tokens.css": ({ root }) => tokensCss(loadGroups(root)),
  "packages/ui/src/styles/theme.css": ({ root }) => themeCss(loadGroups(root)),
  "packages/ui/src/styles/theme-only.css": ({ root }) => themeOnlyCss(loadGroups(root)),
};

const wholeOrPart = [
  ...Object.keys(whole),
  ...Object.keys(sheets),
  MANIFEST,
  REGISTRY,
  ...Object.keys(pageParts({ items: [], files: () => [] })),
  ROADMAP,
  WIKI_ROADMAP,
  READY,
  ...roadmapFiles(),
];

/** Whether sync writes this file, all of it or a part. */
export const isBySync = (path: string) => wholeOrPart.includes(path) || isWritten(path);

/** Every file that sync writes, all of it or a part. Those of a new template once they are there. */
export const written = (root = repo): string[] => [...wholeOrPart, ...writtenFiles(root)];

/** The text of a JSON file with another value for a key, in its place. */
function withKey(library: Library, path: string, key: string, value: unknown): string {
  let json: object;
  try {
    json = JSON.parse(library.read(path));
  } catch {
    throw new Problems(
      `${path}: isn't JSON any more. Take either side of a merge, and run npm run sync.`,
    );
  }
  return JSON.stringify({ ...json, [key]: value }, null, 2);
}

const keys: Readonly<Record<string, string>> = { [MANIFEST]: "exports", [REGISTRY]: "items" };

/**
 * What people wrote in a file, without what sync writes into it: nothing of a list, and all of a file that
 * isn't one. Two versions with the same differ in nothing that isn't written again.
 */
export function byHand(path: string, text: string): string {
  if (isWritten(path)) return "";
  if (!wholeOrPart.includes(path)) return text;
  if (Object.hasOwn(whole, path) || Object.hasOwn(sheets, path)) return "";
  if (path === WIKI_ROADMAP || path === READY || isRoadmapPage(path)) return "";
  const key = keys[path];
  if (key === undefined) {
    return text.replace(/(<!-- *sync:(.*?) *-->)[\s\S]*?(<!-- *\/sync:\2 *-->)/g, "$1$3");
  }
  try {
    return JSON.stringify({ ...JSON.parse(text), [key]: undefined });
  } catch {
    return text;
  }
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
  const problems = [
    ...problemsOf(library),
    ...tokenProblems(loadGroups(root), componentGroups(library.items)),
  ];
  const pages = Object.entries({
    ...pageParts(library),
    [ROADMAP]: roadmapParts(library),
  }).map(([path, parts]) => {
    const page = fill(library.read(path), parts);
    problems.push(...page.problems.map((problem) => `${path}: ${problem}`));
    return [path, page.text] as const;
  });
  const roadmap = pages.find(([path]) => path === ROADMAP)?.[1] ?? "";
  pages.push([WIKI_ROADMAP, wikiRoadmap(roadmap)], ...Object.entries(roadmapPages(library)));
  if (problems.length > 0) throw new Problems(problems.join("\n"));

  const templates = library.items
    .filter((item) => item.kind === "template")
    .map((item) => templateFiles(library, item));
  const code = [
    ...Object.entries(whole).map(
      ([path, make]) => [path, `${FIRST_LINE}\n\n${make(library)}\n`] as const,
    ),
    ...Object.entries(sheets).map(([path, make]) => [path, make(library)] as const),
    [READY, readyList(library)] as const,
    [MANIFEST, withKey(library, MANIFEST, "exports", packageExports(library))] as const,
    [REGISTRY, withKey(library, REGISTRY, "items", registryItems(library))] as const,
    ...templates.flatMap(({ made }) => [...made]),
  ];
  const copies = templates.flatMap((template) => [...template.copies]);
  const current = (path: string) =>
    existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : undefined;
  return {
    pieces: library.items.filter(({ kind }) => kind !== "lib").length,
    looks: countsOf(library).looks,
    outOfDate: new Map(
      [...formatted(code), ...pages, ...copies].filter(([path, text]) => current(path) !== text),
    ),
  };
}
