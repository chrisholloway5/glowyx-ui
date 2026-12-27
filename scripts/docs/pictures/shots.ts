/** Which pictures there are, where they lie, and which have to be taken again. */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { DrawnItem, Item } from "../../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../../apps/docs/src/content/kinds.ts";
import { presetOf } from "../../../apps/docs/src/content/template-look.ts";
import { pagePicture } from "../../../apps/docs/src/content/templates.ts";
import type { Width } from "../../../apps/docs/src/site/picture-src.ts";
import {
  blockFiles,
  type Library,
  neededFiles,
  publicNames,
  SOURCES,
  stemOf,
} from "../../items/library.ts";
import { repo } from "../../items/load.ts";
import { filesIn, folderOf } from "../../templates/files.ts";

/** The folder of all pictures. Git ignores it, and a deploy keeps it from one build to the next. */
export const PICTURES = join(repo, "apps", "docs", "public", "pictures");

export const modes = ["light", "dark"] as const;
export type Mode = (typeof modes)[number];

/** One picture, in each mode. Only a section and a template have a width: the window it is shown in. */
export interface Shot {
  /** What its file is named after: a piece's id, or for one page of a template `pagePicture`. */
  id: string;
  width?: Width;
  /** The page of a template that it shows, and what its address names. */
  page?: string;
  query?: string;
}

const widths: readonly Width[] = [1280, 768, 360];

/** The pictures of a piece. A hook, a theme and a font have none. */
export function picturesOf(item: Item): Shot[] {
  if (isDrawn(item)) return [{ id: item.id }];
  if (item.kind === "block") return widths.map((width) => ({ id: item.id, width }));
  if (item.kind !== "template") return [];
  return item.pages.map(({ path, query }) => ({
    id: pagePicture(item.id, path),
    width: 1280,
    page: path,
    ...(query && { query }),
  }));
}

/** The name of a picture's file: "button-light.webp", "pricing-page-360-dark.webp". */
export const pictureFile = ({ id, width }: Shot, mode: Mode) =>
  `${id}${width ? `-${width}` : ""}-${mode}.webp`;

/** The example that a piece's picture shows. */
export const exampleOf = ({ picture, examples }: Pick<DrawnItem, "picture" | "examples">) =>
  picture?.example ?? examples[0];

/** A change here takes every picture again: raise it when the script draws them in another way. */
const LOOK = 5;

/** What every picture depends on: the colours, sizes and font of the site. */
const COMMON = [
  `${SOURCES}/styles/tokens.css`,
  `${SOURCES}/styles/theme-only.css`,
  "apps/docs/src/fonts/archivo.woff2",
];

/** The files that are a piece's own in what is shown of it: an example, a section, a whole template and its look. */
function ownFiles(library: Library, item: Item): string[] {
  if (isDrawn(item)) return [`apps/docs/src/examples/${exampleOf(item)}.tsx`];
  if (item.kind !== "template") return blockFiles(library, item.id);
  const presets = Object.keys(item.look.settings).flatMap(
    (key) => presetOf[key as keyof typeof presetOf] ?? [],
  );
  return [
    ...filesIn(library.root, folderOf(item.id)),
    ...presets.map((id) => `${SOURCES}/themes/${id}.css`),
  ];
}

/**
 * Gives a function that names the state of a piece's picture: another hash, another picture. It holds
 * the texts of the piece's files, of all they need, and of what the example uses.
 */
export function hashes(library: Library, common: readonly string[] = COMMON) {
  const known = new Map<string, string>();
  const hashOf = (path: string) => {
    const made = known.get(path) ?? createHash("sha256").update(bytes(path)).digest("base64url");
    known.set(path, made);
    return made;
  };
  const bytes = (path: string) => readFileSync(join(library.root, path));
  const needed = neededFiles(library);
  const homes = new Map(publicNames(library).map(({ name, path }) => [name, stemOf(path)]));
  const sources = new Map(library.sources.map((path) => [path.replace(/\.tsx?$/, ""), path]));
  return (item: Item): string => {
    const own = ownFiles(library, item);
    const used = own
      .filter((path) => /\.tsx?$/.test(path))
      .flatMap((path) => library.facts(path).imports)
      .filter(({ from }) => /^glowyx-ui(\/|$)/.test(from))
      .flatMap(({ names }) => names.flatMap((name) => homes.get(name) ?? []));
    const files = new Set(
      [item.id, ...used].flatMap((id) => (library.byId.has(id) ? needed(id) : [])),
    );
    const paths = [...files].flatMap((module) => sources.get(`${SOURCES}/${module}`) ?? []).sort();
    const queries = picturesOf(item).flatMap(({ query }) => query ?? []);
    const notes = "picture" in item ? JSON.stringify(item.picture) : queries.join(" ");
    const parts = [String(LOOK), notes, ...[...common, ...own, ...paths].map(hashOf)];
    return createHash("sha256").update(parts.join("\n")).digest("base64url").slice(0, 16);
  };
}

/** By piece, the hash its pictures were taken with. */
export type Made = Readonly<Record<string, string>>;

const isNote = (name: string) => /^made(?:-\d+)?\.json$/.test(name);

/** Reads what stands beside the pictures. Runs side by side left a file each. */
export function readMade(folder: string): Made {
  if (!existsSync(folder)) return {};
  const notes = readdirSync(folder)
    .filter(isNote)
    .sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  return Object.assign(
    {},
    ...notes.map((name) => JSON.parse(readFileSync(join(folder, name), "utf8"))),
  );
}

/** The pieces whose pictures are missing or out of date: first those that have none at all. */
export function toTake(
  items: readonly Item[],
  hash: (item: Item) => string,
  made: Made,
  folder = PICTURES,
): Item[] {
  const there = new Set(existsSync(folder) ? readdirSync(folder) : []);
  const whole = (item: Item) =>
    picturesOf(item).every((shot) => modes.every((mode) => there.has(pictureFile(shot, mode))));
  const old = items.filter((item) => picturesOf(item).length > 0 && made[item.id] !== hash(item));
  const lost = items.filter((item) => made[item.id] === hash(item) && !whole(item));
  return [...lost, ...old].sort((a, b) => Number(whole(a)) - Number(whole(b)));
}

/** Every nth of a list, for the run `part` of `parts`. */
export const shareOf = <T>(all: readonly T[], part: number, parts: number): T[] =>
  all.filter((_, at) => at % parts === part - 1);

/** Removes the pictures of pieces that are gone, and puts the notes of all runs into one file. */
export function tidy(items: readonly Item[], folder = PICTURES): number {
  if (!existsSync(folder)) return 0;
  const made = readMade(folder);
  const files = new Set(
    items.flatMap((item) =>
      picturesOf(item).flatMap((shot) => modes.map((mode) => pictureFile(shot, mode))),
    ),
  );
  const ids = new Set(items.map(({ id }) => id));
  const names = readdirSync(folder);
  const gone = names.filter((name) => !isNote(name) && !files.has(name));
  for (const name of [...gone, ...names.filter(isNote)]) rmSync(join(folder, name));
  writeMade(folder, Object.fromEntries(Object.entries(made).filter(([id]) => ids.has(id))));
  return gone.length;
}

export function writeMade(folder: string, made: Made, name = "made.json"): void {
  const lines = Object.entries(made).sort(([a], [b]) => (a < b ? -1 : 1));
  writeFileSync(join(folder, name), `${JSON.stringify(Object.fromEntries(lines))}\n`);
}
