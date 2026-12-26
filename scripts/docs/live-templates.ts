/**
 * The whole templates as the docs site has them: each live below /templates/<id>/, and once npm has the
 * package that it needs, as an archive at /templates/<id>.zip. The site and its pictures share one build,
 * which stays until something changes that it is made of.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import type { TemplateItem } from "../../apps/docs/src/content/item.ts";
import { isOut, templateTag, zipHref } from "../../apps/docs/src/content/templates.ts";
import type { Library } from "../items/library.ts";
import { filesOf, zipOf } from "../templates/archive.ts";
import { buildTemplate, pathOf, SITE } from "../templates/build.ts";
import { templatesIn } from "../templates/files.ts";
import { hashes } from "./pictures/shots.ts";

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
/**
 * What Next answers a wrong address with. A host has one such page for the whole site, and it is ours. The
 * template's own stays to look at, as /404/.
 */
const MISSING = ["404.html", "_not-found"];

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
