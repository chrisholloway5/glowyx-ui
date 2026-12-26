/**
 * Counts what is on branches of its own and not checked yet, and writes it into making.json, from which
 * the roadmap says it. Run it now and then, with the names of those branches:
 *   node scripts/roadmap/count.ts --built <branch> --begun <branch> [--id <id>] [--base pieces]
 * On a branch that is built, everything is finished by whoever made it and waits for a second look. An id
 * is a piece of the plan that somebody has begun and not put on a branch. The base is where the next
 * version gathers: what is there isn't counted. Then run `npm run sync`.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { hasPage, kinds } from "../../apps/docs/src/content/kinds.ts";
import { SOURCES } from "../items/library.ts";
import { ENTRIES, loadItems, repo } from "../items/load.ts";
import { KIT } from "../release/contents.ts";
import { ICONS as DRAWINGS } from "../sync/docs-lists.ts";
import { formatted, writeFiles } from "../sync/files.ts";
import {
  groupOf,
  inOrder,
  MAKING,
  type Making,
  type Names,
  PLAN,
  type Plan,
  put,
  wordsOf,
} from "./plan.ts";

const git = (args: string[], input?: string) =>
  execFileSync("git", args, { cwd: repo, input, maxBuffer: 1 << 30, encoding: "utf8" });

/** The files right in a folder of a branch: their names. */
const namesIn = (branch: string, folder: string) =>
  git(["ls-tree", "--name-only", branch, `${folder}/`])
    .split("\n")
    .filter(Boolean)
    .map((path) => path.slice(folder.length + 1));

/** The entries of a branch, but for those that are known. One of a kind that this branch lacks is fine. */
async function itemsOf(branch: string, known: ReadonlySet<string>): Promise<Item[]> {
  const files = namesIn(branch, ENTRIES).filter((file) => !known.has(file.replace(/\.ts$/, "")));
  if (files.length === 0) return [];
  const folder = mkdtempSync(join(tmpdir(), "glowyx-branch-"));
  try {
    git(["archive", `--output=${join(folder, "content.tar")}`, branch, "apps/docs/src/content"]);
    execFileSync("tar", ["-xf", "content.tar"], { cwd: folder });
    return await Promise.all(
      files.map(async (file) => {
        const module = await import(pathToFileURL(join(folder, ENTRIES, file)).href);
        return module.default as Item;
      }),
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** How many drawings a branch has in each category. */
function iconsOf(branch: string): Record<string, number> {
  const found = git(["grep", "-hE", '^  "category": "', branch, "--", `:(glob)${DRAWINGS}/*.json`]);
  const counts: Record<string, number> = {};
  for (const [, category = ""] of found.matchAll(/"category": "([^"]+)"/g))
    counts[category] = (counts[category] ?? 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b, "en")));
}

const { values } = parseArgs({
  options: {
    built: { type: "string", multiple: true, default: [] },
    begun: { type: "string", multiple: true, default: [] },
    id: { type: "string", multiple: true, default: [] },
    base: { type: "string", default: "pieces" },
  },
});

const plan: Plan = JSON.parse(readFileSync(join(repo, PLAN), "utf8"));
const planned = new Map(
  Object.values(plan.pieces).flatMap((names) =>
    Object.entries(names).flatMap(([group, own]) =>
      Object.entries(own).map(([id, words]) => [id, { group, words }] as const),
    ),
  ),
);
const kindOf = new Map((await loadItems()).map(({ id, kind }) => [id, kind]));
const atBase = await itemsOf(values.base, new Set());
/** The text of a file on a branch, and none when it has no such file. */
const read = (branch: string, path: string) =>
  namesIn(branch, posix.dirname(path)).includes(posix.basename(path))
    ? git(["show", `${branch}:${path}`])
    : "";

/** What these branches have and the base hasn't, and these pieces of the plan. */
async function newOn(
  branches: readonly string[],
  known: Set<string>,
  ids: readonly string[] = [],
): Promise<Names> {
  const names: Record<string, Record<string, string>> = {};
  const add = (group: string, id: string, words: string) => {
    if (known.has(id)) return;
    known.add(id);
    put(names, group, id, words);
  };
  for (const branch of branches) {
    for (const item of await itemsOf(branch, known)) {
      if (hasPage(item) || planned.has(item.id)) add(groupOf(item), item.id, wordsOf(item));
    }
    for (const [id, [piece, sign]] of Object.entries(plan.additions)) {
      const own = planned.get(id);
      const kind = kindOf.get(piece);
      const source = kind && kinds[kind].source;
      if (!own || !source) continue;
      const path = `${SOURCES}/${source.folder}/${piece}${source.extension}`;
      if (read(branch, path).includes(sign) && !read(values.base, path).includes(sign))
        add(own.group, id, own.words);
    }
  }
  for (const id of ids) {
    const own = planned.get(id);
    if (!own) throw new Error(`${PLAN} has no "${id}"`);
    add(own.group, id, own.words);
  }
  return inOrder(names);
}

const known = new Set(atBase.map(({ id }) => id));
const built = await newOn(values.built, known);
const begun = await newOn(values.begun, known, values.id);
const branches = [values.base, ...values.built, ...values.begun];

/** The most that a branch has: each kind of these grows on one branch. */
let icons: Record<string, number> = {};
const sum = (counts: Record<string, number>) => Object.values(counts).reduce((a, b) => a + b, 0);
for (const branch of branches) {
  if (namesIn(branch, DRAWINGS).length > sum(icons)) icons = iconsOf(branch);
}
const making: Making = {
  counted: new Date().toISOString().slice(0, 10),
  built,
  begun,
  icons,
  kits: Number(
    branches.some((branch) => namesIn(branch, posix.dirname(KIT)).includes(posix.basename(KIT))),
  ),
};
writeFiles(formatted([[MAKING, JSON.stringify(making)]]));
const count = (names: Names) =>
  Object.values(names).reduce((all, own) => all + Object.keys(own).length, 0);
console.log(`wrote ${MAKING}: ${count(built)} built, ${count(begun)} begun, ${sum(icons)} icons`);
