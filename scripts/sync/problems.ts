/** What is wrong with the pieces, so that a list made from them would be wrong as well. */
import { existsSync } from "node:fs";
import { join, posix } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { variantProblems } from "../../apps/docs/src/content/variants.ts";
import {
  BLOCKS,
  blockFiles,
  byPath,
  FOLDERS,
  type Library,
  publicNames,
  resolveImport,
  SOURCES,
  sourcesOf,
  stemOf,
} from "../items/library.ts";
import { ENTRIES, sourceOf } from "../items/load.ts";
import { startsWithUseClient } from "../registry/lib.ts";
import { leftOverTemplates, templateProblems } from "../templates/problems.ts";
import { camel, pascal } from "./docs-lists.ts";

const EXAMPLES = "apps/docs/src/examples";
const DRAWINGS = "apps/docs/src/variants";
const STAGES = "apps/docs/src/stages";

/** Ids that would take the place of a file or an address with a meaning of its own. */
const TAKEN = ["index", "registry", "icons", "themes", "readme", "config", "styles"];

/** The most a description may have, so that it fits on a line of the CLI and in a table. */
const LONGEST = 160;

/** Something is wrong with what somebody wrote: a line for each problem, and no more to say. */
export class Problems extends Error {}

/** "a chart", "an effect" */
export const aKind = (kind: string) => `${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind}`;

/** What is wrong with an id, for whoever makes one up. */
export function idProblem(id: string): string | undefined {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) {
    return `"${id}" can't be an id: small letters and numbers, with a dash between words`;
  }
  if (TAKEN.includes(id)) return `"${id}" can't be an id: it has a meaning of its own`;
  return undefined;
}

type Say = (path: string, what: string) => void;

/** One line for each problem, "<path>: <what is wrong>", by path. */
export function problemsOf(library: Library): string[] {
  const problems = new Set<string>();
  const say: Say = (path, what) => problems.add(`${path}: ${what}`);
  for (const item of library.items) {
    const itsEntry = `${ENTRIES}/${item.id}.ts`;
    checkWords(item, (what) => say(itsEntry, what));
    checkNames(library, item, (what) => say(itsEntry, what));
    checkFiles(library, item, (what) => say(itsEntry, what), say);
    if (item.kind === "template") templateProblems(library, item, say);
  }
  leftOverTemplates(library, say);
  checkNamesInCode(library, say);
  checkEveryFileHasItsPiece(library, say);
  checkExports(library, say);
  return [...problems].sort(byPath);
}

/** Two ids such as grid-2 and grid2: a list imports each entry by its name in code. */
function checkNamesInCode({ items }: Library, say: Say) {
  const ids = new Map<string, string>();
  for (const { id } of items) {
    const name = camel(id);
    const other = ids.get(name);
    ids.set(name, id);
    if (!other) continue;
    const [first, second] = [id, other].sort(byPath);
    say(
      `${ENTRIES}/${first}.ts`,
      `in code it is ${name}, and so is "${second}": one of them needs another id`,
    );
  }
}

/** What an entry says by itself. */
function checkWords(item: Item, say: (what: string) => void) {
  const wrong = idProblem(item.id);
  if (wrong) say(wrong);
  const { description } = item;
  if (description.length > LONGEST) {
    say(`its description has ${description.length} characters: ${LONGEST} is the most`);
  }
  if (!description.endsWith(".")) say("its description doesn't end in a full stop");
  if ("variants" in item && item.variants) {
    for (const problem of variantProblems(item.variants)) say(problem);
  }
}

/** What an entry says of others. */
function checkNames({ byId }: Library, item: Item, say: (what: string) => void) {
  for (const id of item.needs ?? []) {
    const other = byId.get(id);
    if (!other) say(`it needs "${id}", and no piece is called that`);
    else if (other.kind === "lib" && other.packageOnly) {
      say(`it needs "${id}", which has no registry item`);
    }
  }
  if (item.kind === "block") {
    for (const { region, components } of item.builtWith ?? []) {
      for (const id of components) {
        if (!byId.has(id)) say(`${region} is built with "${id}", and no piece is called that`);
      }
    }
  }
  const examples: string[] = "examples" in item ? [...item.examples] : [];
  // The table of variants is a page of its own.
  if ("variants" in item && item.variants) examples.push("variants");
  for (const exception of ("exceptions" in item ? item.exceptions : undefined) ?? []) {
    if (exception.example !== undefined && !examples.includes(exception.example)) {
      say(`an exception is about "${exception.example}", which isn't one of its examples`);
    }
  }
}

function checkFiles(library: Library, item: Item, say: (what: string) => void, sayOf: Say) {
  const { id, kind } = item;
  const there = (path: string) => existsSync(join(library.root, path));
  const found = sourcesOf(library, id);
  const [source] = found;
  const inSources = !["block", "template", "theme", "font"].includes(kind);
  const wanted = sourceOf(item);
  if (!inSources) {
    if (source) say(`${source} has the same name, and ${aKind(kind)} has no file there`);
  } else if (found.length > 1) {
    say(`it has ${found.length} source files: ${found.join(" and ")}`);
  } else if (!source) {
    say(`it has no source file${wanted ? `: ${wanted}` : ` in ${SOURCES}`}`);
  } else if (wanted && source !== wanted) {
    say(`it is ${source}, and the file of ${aKind(kind)} is ${wanted}`);
  }
  if (kind === "theme" && wanted && !there(wanted)) say(`it has no source file: ${wanted}`);
  if (kind === "block" && wanted) {
    if (!there(wanted)) say(`it has no component: ${wanted}`);
    else if (!library.facts(wanted).exports.some(({ name }) => name === pascal(id))) {
      sayOf(wanted, `exports no ${pascal(id)}`);
    }
    for (const path of blockFiles(library, id)) checkImports(library, path, sayOf);
    const stage = `${STAGES}/${id}.tsx`;
    if (item.stage && !there(stage)) say(`it is drawn on a stage, and there is no ${stage}`);
    if (!item.stage && there(stage)) say(`it says nothing of its stage, ${stage}`);
  }

  if ("examples" in item) {
    for (const name of item.examples) {
      if (!name.startsWith(`${id}-`))
        say(`the name of its example "${name}" doesn't start with "${id}-"`);
      const example = `${EXAMPLES}/${name}.tsx`;
      if (!there(example)) say(`it has no ${example}`);
      else if (needsDirective(library, example)) {
        sayOf(
          example,
          'has a hook, a handler or a function for a component: start it with "use client"',
        );
      }
    }
  }
  if ("variants" in item) {
    const drawing = `${DRAWINGS}/${id}.tsx`;
    if (item.variants && !there(drawing)) say(`it has variants, and no ${drawing} that draws them`);
    if (!item.variants && there(drawing)) say(`it has no variants for ${drawing} to draw`);
  }
}

/** A hook that a server doesn't have, or a handler. */
const INTERACTIVE =
  /\b(?!useId\b|useMemo\b|useCallback\b)use[A-Z]\w*(?:<[^()]*>)?\(|\son[A-Z]\w*=\{/;
/** A function as a prop or as the children. */
const FUNCTION = /[=>]\s*\{\s*(?:async\s+)?(?:\w+|\([^)]*\))\s*=>/;

/** Whether Next.js, which takes a page's files for server components, refuses this example. */
function needsDirective(library: Library, path: string): boolean {
  const source = library.read(path);
  if (startsWithUseClient(source)) return false;
  if (INTERACTIVE.test(source)) return true;
  if (!FUNCTION.test(source)) return false;
  const used = new Set(library.facts(path).imports.flatMap(({ names }) => names));
  return publicNames(library).some(
    ({ name, path: home }) => used.has(name) && startsWithUseClient(library.read(home)),
  );
}

/** The other way round: a file that no entry names is one that nobody will ever see. */
function checkEveryFileHasItsPiece(library: Library, say: Say) {
  const { byId, items } = library;
  const noEntry = (id: string) => `has no entry: ${ENTRIES}/${id}.ts`;
  for (const path of library.sources) {
    const folder = posix.dirname(path).slice(SOURCES.length + 1);
    if (!FOLDERS.some((known) => known === folder)) say(path, "is in a folder that no kind has");
    if (!byId.has(stemOf(path))) say(path, noEntry(stemOf(path)));
    checkImports(library, path, say);
  }
  for (const path of library.files(`${SOURCES}/themes`)) {
    const id = posix.basename(path).replace(/\.css$/, "");
    if (/\.test\.tsx?$/.test(path)) continue;
    if (byId.get(id)?.kind !== "theme") say(path, noEntry(id));
  }
  const folders = new Set(
    library
      .files(BLOCKS)
      .map((path) => path.slice(BLOCKS.length + 1).split("/"))
      .flatMap(([folder = "", file]) => (file ? [folder] : [])),
  );
  for (const id of folders) {
    if (byId.get(id)?.kind !== "block") say(`${BLOCKS}/${id}`, noEntry(id));
  }

  const homes = new Map<string, string[]>();
  for (const item of items) {
    for (const name of "examples" in item ? item.examples : []) {
      homes.set(name, [...(homes.get(name) ?? []), item.id]);
    }
  }
  for (const [name, ids] of homes) {
    if (ids.length > 1)
      say(`${EXAMPLES}/${name}.tsx`, `belongs to ${ids.join(" and ")}: to one only`);
  }
  for (const path of library.files(EXAMPLES).filter((path) => path.endsWith(".tsx"))) {
    if (!path.endsWith(".test.tsx") && !homes.has(stemOf(path))) {
      say(path, "is an example that no entry names");
    }
  }
  const drawings = [DRAWINGS, STAGES].flatMap((folder) => library.files(folder));
  for (const path of drawings.filter((path) => path.endsWith(".tsx"))) {
    const id = stemOf(path);
    if (path.endsWith(".test.tsx") || byId.has(id)) continue;
    say(path, noEntry(id));
  }
}

/** An import that leads nowhere would leave a file out of what a piece needs. */
function checkImports(library: Library, path: string, say: Say) {
  for (const { from } of library.facts(path).imports) {
    if (from.startsWith(".") && !resolveImport(library, from, path)) {
      say(path, `imports "${from}", which isn't there`);
    }
  }
}

function checkExports(library: Library, say: Say) {
  for (const path of library.sources) {
    for (const problem of library.facts(path).problems) say(path, problem);
  }
  const homes = new Map<string, string[]>();
  for (const { name, path } of publicNames(library)) {
    homes.set(name, [...(homes.get(name) ?? []), path]);
  }
  for (const [name, paths] of homes) {
    if (paths.length > 1) {
      say(paths[0] ?? "", `exports ${name}, and so does ${paths.slice(1).join(" and ")}`);
    }
  }
  for (const item of library.items) {
    if (item.kind !== "lib") continue;
    const [home] = sourcesOf(library, item.id);
    for (const name of item.exports ?? []) {
      if (home && !homes.get(name)?.includes(home)) {
        say(`${ENTRIES}/${item.id}.ts`, `lists ${name}, which ${home} doesn't export`);
      }
      // A piece may pass a listed name on. One of its own by that name would reach nobody.
      for (const path of library.sources) {
        if (path === home || library.byId.get(stemOf(path))?.kind === "lib") continue;
        const { exports, imports } = library.facts(path);
        if (!exports.some((each) => each.name === name)) continue;
        const passedOn = imports.some(
          ({ from, names }) => names.includes(name) && resolveImport(library, from, path) === home,
        );
        if (!passedOn) say(path, `exports ${name}, which is ${home}'s: give it another name`);
      }
    }
  }
}
