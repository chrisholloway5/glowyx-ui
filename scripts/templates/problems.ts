/** What is wrong with the whole templates: with what an entry says, and with the files in its folder. */
import { existsSync, readdirSync } from "node:fs";
import { join, posix } from "node:path";
import type { TemplateItem } from "../../apps/docs/src/content/item.ts";
import { BLOCKS, blockFiles, type Library, stemOf } from "../items/library.ts";
import { ENTRIES, repo } from "../items/load.ts";
import {
  BASE,
  filesIn,
  folderOf,
  isWritten,
  packagesIn,
  SHARED_FILES,
  sectionsOf,
  TEMPLATES,
  versionsIn,
} from "./files.ts";

type Say = (path: string, what: string) => void;

/** What each has of its own, whatever it is about. */
const OWN = ["README.md", "app/globals.css", "app/icon.svg", "app/layout.tsx", "content/site.ts"];

const foldersIn = (path: string) =>
  existsSync(path)
    ? readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? [entry.name] : [],
      )
    : [];

/** Whether Next.js finds a page at an address. app/work/[project]/page.tsx has that of every project. */
function hasPage(folder: string, address: string): boolean {
  if (address === "/404") return existsSync(join(folder, "not-found.tsx"));
  const isPage = (path: string) => existsSync(join(path, "page.tsx"));
  const walk = (path: string, [first, ...rest]: readonly string[]): boolean => {
    if (first === undefined && isPage(path)) return true;
    return foldersIn(path).some((name) => {
      const inside = join(path, name);
      // A folder in round brackets is no part of the address.
      if (name.startsWith("(")) return walk(inside, first === undefined ? [] : [first, ...rest]);
      if (first === undefined) return name.startsWith("[[...") && isPage(inside);
      if (/^\[\[?\.\.\./.test(name)) return isPage(inside);
      return (name === first || name.startsWith("[")) && walk(inside, rest);
    });
  };
  return walk(folder, address.split("/").filter(Boolean));
}

/** What an entry says that isn't so, and what its folder lacks or has too much. */
export function templateProblems(
  library: Library,
  item: TemplateItem,
  say: Say,
  shared: readonly string[] = SHARED_FILES,
): void {
  const { byId, root } = library;
  const folder = folderOf(item.id);
  const itsEntry = `${ENTRIES}/${item.id}.ts`;
  for (const path of OWN) {
    if (!existsSync(join(root, folder, path))) say(itsEntry, `it has no ${folder}/${path}`);
  }

  const seen = new Set<string>();
  for (const { path } of item.pages) {
    if (seen.has(path)) say(itsEntry, `two of its pages are at ${path}`);
    seen.add(path);
    if (!hasPage(join(root, folder, "app"), path)) {
      say(itsEntry, `it has a page at ${path}, and ${folder}/app has none`);
    }
  }
  const sections = sectionsOf(item);
  for (const id of sections) {
    if (byId.get(id)?.kind !== "block") say(itsEntry, `"${id}" is no section`);
  }
  if (byId.get(item.look.pairing)?.kind !== "font") {
    say(itsEntry, `"${item.look.pairing}" is no pairing of fonts`);
  }

  const libs: readonly string[] = item.libs ?? [];
  for (const id of libs) {
    const lib = byId.get(id);
    if (lib?.kind !== "lib") say(itsEntry, `"${id}" is no lib`);
    else if (lib.exports) say(itsEntry, `"${id}" is in glowyx-ui, so it needs no file of its own`);
  }
  for (const path of filesIn(root, `${folder}/lib`)) {
    if (isWritten(path, root) && !libs.includes(stemOf(path))) {
      const name = posix.basename(path);
      if (!shared.includes(`lib/${name}`)) {
        say(path, "has the name of a lib of ours that the entry doesn't name");
      }
    }
  }

  // A folder there is a section's: what is the template's own stands beside them.
  const known = new Set(
    sections.flatMap((id) =>
      blockFiles(library, id).map((path) => `${folder}/components${path.slice(BLOCKS.length)}`),
    ),
  );
  for (const path of filesIn(root, `${folder}/components`)) {
    if (posix.dirname(path) !== `${folder}/components` && !known.has(path)) {
      say(path, "is no file of a section that the entry names");
    }
  }

  for (const path of shared) {
    if (!existsSync(join(repo, BASE, path)) && existsSync(join(root, folder, path))) {
      say(`${folder}/${path}`, `is left from ${BASE}, which hasn't got it any more`);
    }
  }

  const versionOf = versionsIn(root);
  for (const path of filesIn(root, folder)) {
    for (const name of new Set(packagesIn(path, library.read(path)))) {
      if (!versionOf(name)) say(path, `imports "${name}", which this repository has no version of`);
    }
  }
}

/** A folder that no entry names is one that nobody will ever see. */
export function leftOverTemplates({ byId, root }: Library, say: Say): void {
  for (const id of foldersIn(join(root, TEMPLATES))) {
    if (byId.get(id)?.kind !== "template") {
      say(folderOf(id), `has no entry of a template: ${ENTRIES}/${id}.ts`);
    }
  }
}
