/** Which files are a piece's own, what it lacks, and which pieces a change is about. No commands run here. */
import type { Item } from "../../apps/docs/src/content/item.ts";
import { BLOCKS, type Library, neededFiles, SOURCES, sourcesOf } from "../items/library.ts";
import { ENTRIES, sourceOf } from "../items/load.ts";

const DOCS = "apps/docs/src";
const SPECS = "packages/ui/e2e/items";

/** Where a piece's own file is: `undefined` for a font, and for shared code that isn't there. */
export function sourcePath(library: Library, item: Item): string | undefined {
  return item.kind === "lib" ? sourcesOf(library, item.id)[0] : sourceOf(item);
}

const testOf = (path: string) => path.replace(/\.(tsx?)$/, ".test.$1");
const examplePath = (name: string) => `${DOCS}/examples/${name}.tsx`;

/** Every file of a piece that is there, by path. */
export function ownFiles(library: Library, item: Item): string[] {
  const { id } = item;
  const source = sourcePath(library, item);
  const wanted = [
    `${ENTRIES}/${id}.ts`,
    ...(source ? [source, testOf(source), testOf(source).replace(/\.ts$/, ".tsx")] : []),
    ...("examples" in item ? item.examples.map(examplePath) : []),
    `${DOCS}/variants/${id}.tsx`,
    `${DOCS}/playgrounds/${id}.tsx`,
    `${DOCS}/stages/${id}.tsx`,
    `${SPECS}/${id}.spec.ts`,
    `${SPECS}/${id}.fixture.tsx`,
    `.changeset/${id}.md`,
  ];
  const folders = [`${SOURCES}`, DOCS, SPECS, ".changeset"].flatMap((folder) =>
    library.files(folder),
  );
  const there = new Set(folders);
  const block = item.kind === "block" ? library.files(`${BLOCKS}/${id}`) : [];
  return [...new Set([...wanted.filter((path) => there.has(path)), ...block])].sort();
}

/**
 * What is missing or unfinished: `<path>: <what is wrong>` for each. `isNew` is for a piece that the
 * library didn't have before, which needs a line in the changelog.
 */
export function fileProblems(library: Library, item: Item, isNew: boolean): string[] {
  const { id, kind } = item;
  const files = ownFiles(library, item);
  const has = (path: string) => files.includes(path);
  const problems: string[] = [];
  const need = (path: string, what: string) => {
    if (!has(path)) problems.push(`${path}: ${what}`);
  };

  const source = sourcePath(library, item);
  if (source) need(source, "isn't there, and is the piece itself");
  else if (kind === "lib") problems.push(`${SOURCES}/lib/${id}.ts: isn't there, nor in hooks/`);
  if (kind === "block") {
    if (!files.some((path) => /\.test\.tsx?$/.test(path))) {
      problems.push(`${BLOCKS}/${id}/${id}.test.tsx: isn't there: every template has a test`);
    }
  } else if (source && kind !== "theme") {
    const tests = [testOf(source), testOf(source).replace(/\.ts$/, ".tsx")];
    // Shared code that was there before may be tested by the pieces that use it.
    if (!tests.some(has) && (kind !== "lib" || isNew)) {
      problems.push(`${tests[0]}: isn't there: every piece has tests of its own`);
    }
  }
  if ("examples" in item) {
    for (const name of item.examples)
      need(examplePath(name), "isn't there, and the entry names it");
  }
  const drawing = `${DOCS}/variants/${id}.tsx`;
  if ("variants" in item && item.variants) need(drawing, "isn't there, and the entry has variants");
  else if (has(drawing)) problems.push(`${drawing}: is there, and the entry has no variants`);
  // The changelog is the package's: it holds no template and no font, and shared code is nobody's news.
  if (isNew && kind !== "lib" && kind !== "block" && kind !== "font") {
    need(`.changeset/${id}.md`, "isn't there: a new piece says so");
  }

  for (const path of files) {
    for (const [at, line] of library.read(path).split("\n").entries()) {
      const [, what] = /\bTODO: *(.*)/.exec(line) ?? [];
      if (what !== undefined) problems.push(`${path}:${at + 1}: to do: ${tidy(what)}`);
    }
  }
  return problems;
}

/** The end of a comment, or of a text in code, isn't part of what is to do. */
const tidy = (what: string) => what.replace(/(\*\/|["'`][\])},; ]*)\s*$/, "").trim();

/** Tells which piece a file belongs to: `undefined` for a file that is nobody's own. */
export function ownerIn(library: Library): (path: string) => string | undefined {
  const examples = new Map(
    library.items.flatMap((item) =>
      "examples" in item ? item.examples.map((name) => [examplePath(name), item.id] as const) : [],
    ),
  );
  const folders = [
    `${SOURCES}/`,
    `${ENTRIES}/`,
    `${DOCS}/variants/`,
    `${DOCS}/playgrounds/`,
    `${DOCS}/stages/`,
    `${SPECS}/`,
    ".changeset/",
  ];
  return (path) => {
    if (examples.has(path)) return examples.get(path);
    if (path === `${SOURCES}/styles/tokens.css`) return "theme";
    const [, block] = path.startsWith(`${BLOCKS}/`)
      ? path.slice(DOCS.length).split("/blocks/")
      : [];
    const id = block
      ? block.split("/")[0]
      : folders.some((folder) => path.startsWith(folder))
        ? path.replace(/^.*\//, "").replace(/(\.(test|spec|fixture))?\.\w+$/, "")
        : undefined;
    return id !== undefined && library.byId.has(id) ? id : undefined;
  };
}

export interface Changed {
  ids: string[];
  /** Set when so many pieces use what changed that only those with changed files of their own are taken. */
  leftOut: number;
}

/** The pieces that changed, or that use a file of ours that changed, in the lists' order. */
export function changedPieces(library: Library, paths: readonly string[], most = 20): Changed {
  const owner = ownerIn(library);
  const own = new Set(paths.flatMap((path) => owner(path) ?? []));
  const sources = new Set(
    paths
      .filter((path) => path.startsWith(`${SOURCES}/`) && !/\.test\.tsx?$/.test(path))
      .map((path) => path.slice(SOURCES.length + 1).replace(/\.tsx?$/, "")),
  );
  const needed = neededFiles(library);
  const users = library.items.filter(
    ({ id, kind }) =>
      own.has(id) || (kind !== "lib" && needed(id).some((module) => sources.has(module))),
  );
  if (users.length <= most) return { ids: users.map(({ id }) => id), leftOut: 0 };
  const ids = users.map(({ id }) => id).filter((id) => own.has(id));
  return { ids, leftOut: users.length - ids.length };
}
