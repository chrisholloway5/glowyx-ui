/**
 * The whole templates as the docs site has them: each live below /templates/<id>/, and once npm has the
 * package that it needs, as an archive at /templates/<id>.zip. The site and its pictures share one build,
 * which stays until something changes that it is made of.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import type { TemplateItem } from "../../apps/docs/src/content/item.ts";
import { isOut, templateTag, zipHref } from "../../apps/docs/src/content/templates.ts";
import { hashes } from "../docs/pictures/shots.ts";
import { pack, zip } from "../docs/zip.ts";
import type { Library } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { buildTemplate, pathOf, SITE } from "./build.ts";
import { filesIn, folderOf } from "./files.ts";

/** What a live site is made with, besides the template's own files and the pieces in it. */
const COMMON = [
  "package-lock.json",
  "packages/ui/bin/glowyx-ui.js",
  "packages/ui/src/styles/theme.css",
  "packages/ui/src/styles/tokens.css",
  "scripts/docs/font-files.json",
  "scripts/templates/build.ts",
];

/** Beside the pages of a live site: what it was made of. It stays on this machine. */
const NOTE = ".made";
/** The pages for a wrong address. A host has one for the whole site, and it is ours. */
const MISSING = ["404", "404.html", "_not-found"];

export const templatesIn = ({ items }: Pick<Library, "items">): TemplateItem[] =>
  items.filter((item) => item.kind === "template");

/** Builds those that aren't built yet, or have changed since. Gives the ids of the ones it built. */
export async function buildLive(
  library: Library,
  wanted: readonly TemplateItem[] = templatesIn(library),
): Promise<string[]> {
  const hash = hashes(library, COMMON);
  const built: string[] = [];
  // One after the other: a build takes every core there is.
  for (const item of wanted) {
    const note = join(SITE, pathOf(item.id), NOTE);
    const now = `${process.env.DOCS_BASE_PATH ?? ""} ${hash(item)}`;
    if (existsSync(note) && readFileSync(note, "utf8") === now) continue;
    await buildTemplate(item.id);
    writeFileSync(note, now);
    built.push(item.id);
  }
  return built;
}

/** Puts the live sites into an export. */
export function putLive(out: string, templates: readonly TemplateItem[]): void {
  for (const { id } of templates) {
    const from = join(SITE, pathOf(id));
    cpSync(from, join(out, pathOf(id)), {
      recursive: true,
      filter: (path) => dirname(path) !== from || ![NOTE, ...MISSING].includes(basename(path)),
    });
  }
}

function git(...args: string[]): Buffer {
  const { status, stdout, stderr } = spawnSync("git", args, {
    cwd: repo,
    maxBuffer: 256 * 1024 * 1024,
  });
  if (status !== 0) throw new Error(`git ${args.join(" ")}: ${stderr}`);
  return stdout;
}

/** The files of a template, by their path in it: as this checkout has them, or as a commit does. */
export function filesOf(id: string, commit?: string): Map<string, Buffer> {
  const folder = `${folderOf(id)}/`;
  const paths = commit
    ? git("ls-tree", "-r", "-z", "--name-only", commit, folder)
        .toString()
        .split("\0")
        .filter(Boolean)
    : filesIn(repo, folderOf(id));
  if (paths.length === 0) throw new Error(`${commit ?? "This checkout"} has no ${folder}`);
  return new Map(
    paths.map((path) => [
      path.slice(folder.length),
      commit ? git("show", `${commit}:${path}`) : readFileSync(join(repo, path)),
    ]),
  );
}

/** The archive of a template: one folder with its name, as the command makes one. */
export const zipOf = (id: string, files: ReadonlyMap<string, Uint8Array>): Buffer =>
  zip([...files].map(([path, content]) => pack(`${id}/${path}`, content)));

/**
 * Puts the archives into an export: of the templates whose package npm has, as the release has them that
 * people get from there. On a machine that knows nothing of npm they are of this checkout.
 */
export function putZips(out: string, templates: readonly TemplateItem[]): string[] {
  return templates.filter(isOut).map((item) => {
    const files = filesOf(item.id, process.env.NPM_VERSION ? templateTag(item) : undefined);
    const path = join(out, zipHref(item));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, zipOf(item.id, files));
    return item.id;
  });
}
