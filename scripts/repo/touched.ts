/**
 * What a pull request can change, so that ci.yml checks that and nothing else: which pieces, by their
 * ids, whether the library has to be looked at as a whole, and whether the docs site has.
 *   node scripts/repo/touched.ts HEAD^1     what the commit that is checked out changes against that one
 *   node scripts/repo/touched.ts main       the same against main
 * A piece is touched when a file of its own changed, or when one of its files uses one that did, all the
 * way up: its source, its tests, its examples, its table of variants. A file that isn't clearly one
 * piece's own touches every piece. scripts/repo/jobs.ts makes the jobs of it.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ownerIn } from "../item/pieces.ts";
import { BLOCKS, FOLDERS, type Library, loadLibrary, SOURCES } from "../items/library.ts";
import { ENTRIES, repo } from "../items/load.ts";
import { usersIn } from "../items/users.ts";
import { byHand, isBySync } from "../sync/lists.ts";
import { folderOf } from "../templates/files.ts";
import { usesOf } from "../templates/uses.ts";

/**
 * What people read on GitHub, and our answers for the badge's site. Only unit tests open these files, and
 * no job leaves those out.
 */
const WORDS: readonly string[] = [
  ".bestpractices.json",
  "CODE_OF_CONDUCT.md",
  "CONTRIBUTING.md",
  "ROADMAP.md",
  "SECURITY.md",
  "SUPPORT.md",
  "docs/",
  // How far the next version is, which the roadmap shows.
  "scripts/release/ready.json",
  // What is planned and what is being made, which only the roadmap names.
  "scripts/roadmap/icons.json",
  "scripts/roadmap/making.json",
  "scripts/roadmap/plan.json",
  "wiki/",
];

/** The browser tests of the whole templates. One that is named after a template is that one's alone. */
const TEMPLATE_TESTS = "packages/ui/e2e/templates/";

/**
 * What every whole template is made with and checked by, and no piece is. touched.test.ts finds out when
 * one is missing.
 */
const TEMPLATES: readonly string[] = [
  "scripts/templates/",
  TEMPLATE_TESTS,
  "apps/docs/src/content/template-look.ts",
  // The archive that people download, and the package to try it with.
  "scripts/docs/local-package.ts",
  "scripts/docs/zip.ts",
  // The stylesheet with its fonts, and their files.
  "apps/docs/src/site/fonts/family.ts",
  "apps/docs/src/site/fonts/install.ts",
  "scripts/docs/fonts/package.ts",
];

/** The version of each font's package. Only another one of its own fonts touches a template. */
const FONT_FILES = "scripts/docs/font-files.json";

/** A note for the changelog, which a release reads. */
const NOTE = /^\.changeset\/[\w-]+\.md$/;

/** The docs site and its scripts. It shows the whole templates too. */
const SITE: readonly string[] = ["apps/docs/", "scripts/docs/", "templates/", ...TEMPLATES];

/** What the other jobs read of the site all the same. touched.test.ts finds out when one is missing. */
export const SHARED: readonly string[] = [
  "apps/docs/package.json",
  "apps/docs/src/blocks/",
  "apps/docs/src/content/families.ts",
  "apps/docs/src/content/item.ts",
  "apps/docs/src/content/items/",
  "apps/docs/src/content/kinds.ts",
  "apps/docs/src/content/shared/",
  "apps/docs/src/content/source-file.ts",
  "apps/docs/src/content/theme-css.ts",
  "apps/docs/src/content/types.ts",
  // The oldest TypeScript, which the package's types are read with, and what packs the package for that.
  "apps/docs/src/content/typescript.ts",
  "apps/docs/src/content/variants.ts",
  "apps/docs/src/examples/",
  // A browser test draws letters with one of them.
  "apps/docs/src/fonts/",
  "apps/docs/src/stages/",
  "apps/docs/src/variants/",
  // Vite follows it for each example.
  "apps/docs/tsconfig.json",
  "scripts/docs/local-package.ts",
];

const EXAMPLES = "apps/docs/src/examples/";

/** The files that are one piece's own. A theme's sheet isn't among them: many tests read it. */
const OWN: readonly RegExp[] = [
  new RegExp(`^${SOURCES}/(?:${FOLDERS.join("|")})/[\\w-]+(?:\\.test)?\\.tsx?$`),
  /^packages\/ui\/e2e\/items\/[\w-]+\.(?:spec\.ts|fixture\.tsx)$/,
  new RegExp(`^${EXAMPLES}[\\w-]+\\.tsx$`),
  /^apps\/docs\/src\/(?:stages|variants)\/[\w-]+\.tsx$/,
  new RegExp(`^${ENTRIES}/[\\w-]+\\.ts$`),
  new RegExp(`^${BLOCKS}/[\\w-]+/`),
];

/**
 * A drawing of the icon set: its own file, and no piece is made of it. The set is checked, built and shown
 * as a whole. What several drawings share, in icons/parts, isn't one.
 */
const DRAWING = /^packages\/ui\/icons\/[\w-]+\.json$/;

const isIn = (path: string, places: readonly string[]) =>
  places.some((place) => path.startsWith(place));

/** Whether it is only there for people to read. */
export const isWords = (path: string): boolean => isIn(path, WORDS) || NOTE.test(path);

/** Whether nothing but the site is made of it. */
export const isOfTheSite = (path: string): boolean => isIn(path, SITE) && !isIn(path, SHARED);

/** Whether it is a drawing of the icon set. */
export const isDrawing = (path: string): boolean => DRAWING.test(path);

/** Whether it is, or was, one piece's own file. */
export const isOwn = (path: string): boolean => OWN.some((own) => own.test(path));

export interface Touched {
  /** Whether the package and the registry can be another: every check of the whole library runs then. */
  pieces: boolean;
  site: boolean;
  /** The pieces to check one by one, in the lists' order. */
  only: "all" | readonly string[];
  /** The whole templates to build and check, by their ids. */
  templates: readonly string[];
  /** The files that touch every piece. */
  because: readonly string[];
}

/** The templates whose own files changed, or that are made of something that did. */
function touchedTemplates(
  library: Library,
  paths: readonly string[],
  only: ReadonlySet<string> | "all",
  fonts: ReadonlySet<string> = new Set(),
): string[] {
  const all = library.items.filter((item) => item.kind === "template");
  const isNamedAfter = (id: string, path: string) => path.startsWith(`${TEMPLATE_TESTS}${id}.`);
  const isShared = (path: string) =>
    isIn(path, TEMPLATES) && !all.some(({ id }) => isNamedAfter(id, path));
  if (only === "all" || paths.some(isShared)) return all.map(({ id }) => id);
  const uses = usesOf(library);
  const newFonts = library.items.filter(
    (item) => item.kind === "font" && fonts.has(item.font.dependency),
  );
  const changed = new Set([...only, ...newFonts.map(({ id }) => id)]);
  return all
    .filter((item) => {
      const folder = `${folderOf(item.id)}/`;
      return (
        only.has(item.id) ||
        paths.some((path) => path.startsWith(folder) || isNamedAfter(item.id, path)) ||
        [...uses(item)].some((id) => changed.has(id))
      );
    })
    .map(({ id }) => id);
}

/**
 * What these files touch. `written` are those among them in which only what `npm run sync` writes is
 * another: every job writes it again, from files that are in the list themselves. `fonts` are the packages
 * of fonts with another version.
 */
export function touched(
  paths: readonly string[],
  library: Library,
  written: ReadonlySet<string> = new Set(),
  fonts?: ReadonlySet<string>,
): Touched {
  // Without any file nobody knows, so then it is everything.
  if (paths.length === 0) {
    const templates = touchedTemplates(library, [], "all");
    return { pieces: true, site: true, only: "all", templates, because: [] };
  }
  const matter = paths.filter((path) => !isWords(path) && !isOfTheSite(path));
  const sorted = {
    pieces: matter.length > 0,
    site: !paths.every(isWords),
  };
  const owner = ownerIn(library);
  const ids = new Set<string>();
  const because: string[] = [];
  const own: string[] = [];
  for (const path of matter) {
    if (isDrawing(path) || written.has(path)) continue;
    const owners = isOwn(path) ? ownersOf(library, owner, path) : undefined;
    if (!owners) because.push(path);
    else {
      own.push(path);
      for (const id of owners) ids.add(id);
    }
  }
  if (because.length > 0) {
    return { ...sorted, only: "all", templates: touchedTemplates(library, paths, "all"), because };
  }
  for (const path of usersIn(library)(own)) {
    const id = isOwn(path) ? owner(path) : undefined;
    if (id !== undefined) ids.add(id);
  }
  const only = library.items.filter(({ id }) => ids.has(id)).map(({ id }) => id);
  return { ...sorted, only, templates: touchedTemplates(library, paths, ids, fonts), because };
}

/** The pieces whose own file this is: none when it left with its piece, `undefined` when nobody knows. */
function ownersOf(
  library: Library,
  owner: (path: string) => string | undefined,
  path: string,
): string[] | undefined {
  const id = owner(path);
  if (id !== undefined) return [id];
  // An example that no entry names: it is new, or it is gone. Its name begins with its piece's.
  const name = path.startsWith(EXAMPLES) ? path.slice(EXAMPLES.length, -".tsx".length) : "";
  const likely = library.items.filter(({ id }) => name.startsWith(`${id}-`)).map(({ id }) => id);
  if (likely.length > 0) return likely;
  return existsSync(join(library.root, path)) ? undefined : [];
}

export interface Changes {
  paths: string[];
  /** Those in which only what `npm run sync` writes is another. */
  written: Set<string>;
  /** The packages of fonts that have another version, or are new or gone. */
  fonts: Set<string>;
}

/** What HEAD changes against another commit. */
export function changesSince(before: string, root = repo): Changes {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  // Without --no-renames only the new name of a moved file would be there.
  const changed = git("diff", "--name-only", "--no-renames", "-z", before, "HEAD");
  const paths = changed.split("\0").filter(Boolean);
  const textAt = (commit: string, path: string) =>
    git("ls-tree", "--name-only", commit, "--", path) ? git("show", `${commit}:${path}`) : "";
  const same = (path: string) =>
    byHand(path, textAt(before, path)) === byHand(path, textAt("HEAD", path));
  const versionsAt = (commit: string): Record<string, { version: string }> =>
    JSON.parse(textAt(commit, FONT_FILES) || "{}");
  const [old, now] = paths.includes(FONT_FILES)
    ? [versionsAt(before), versionsAt("HEAD")]
    : [{}, {}];
  return {
    paths,
    written: new Set(paths.filter((path) => isBySync(path) && same(path))),
    fonts: new Set(
      Object.keys({ ...old, ...now }).filter((name) => old[name]?.version !== now[name]?.version),
    ),
  };
}

/** What HEAD touches against another commit. */
export function touchedSince(before: string, library: Library, root = repo): Touched {
  const { paths, written, fonts } = changesSince(before, root);
  return touched(paths, library, written, fonts);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [before = "HEAD^1"] = process.argv.slice(2);
  const library = await loadLibrary();
  const { pieces, site, only, templates, because } = touchedSince(before, library);
  console.log(`the whole library: ${pieces}\nthe docs site: ${site}`);
  if (only === "all")
    console.log(`every piece, because of:\n${because.join("\n") || "nothing known"}`);
  else console.log(`${only.length} pieces: ${only.join(" ")}`);
  console.log(`${templates.length} templates: ${templates.join(" ")}`);
}
