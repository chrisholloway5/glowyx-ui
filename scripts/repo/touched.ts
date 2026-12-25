/**
 * What a pull request can change, as outputs of a step: `pieces=true` and `site=true`. ci.yml leaves out
 * the jobs that check the pieces, the package and the registry when all it touches is the docs site, and
 * those of the site too when it is only words for people.
 *   node scripts/repo/touched.ts HEAD^1     what the commit that is checked out changes against that one
 *   node scripts/repo/touched.ts            both true: on main, by hand and before a release all is checked
 */
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** What people read on GitHub. Only unit tests open it, and no job leaves those out. */
const WORDS: readonly string[] = [
  "CODE_OF_CONDUCT.md",
  "CONTRIBUTING.md",
  "SECURITY.md",
  "SUPPORT.md",
  "docs/",
  "wiki/",
];

/** The docs site and its scripts. */
const SITE: readonly string[] = ["apps/docs/", "scripts/docs/"];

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
  "apps/docs/src/content/variants.ts",
  "apps/docs/src/examples/",
  // A browser test draws letters with one of them.
  "apps/docs/src/fonts/",
  "apps/docs/src/variants/",
  // Vite follows it for each example.
  "apps/docs/tsconfig.json",
];

const isIn = (path: string, places: readonly string[]) =>
  places.some((place) => path.startsWith(place));

/** Whether it is only there for people to read. */
export const isWords = (path: string): boolean => isIn(path, WORDS);

/** Whether nothing but the site is made of it. */
export const isOfTheSite = (path: string): boolean => isIn(path, SITE) && !isIn(path, SHARED);

/** Without any file nobody knows, so then it is everything. */
export const touched = (paths: readonly string[]): { pieces: boolean; site: boolean } => ({
  pieces: paths.length === 0 || paths.some((path) => !isWords(path) && !isOfTheSite(path)),
  site: paths.length === 0 || !paths.every(isWords),
});

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [before] = process.argv.slice(2);
  // Without --no-renames only the new name of a moved file would be there.
  const asked = ["diff", "--name-only", "--no-renames", "-z", before ?? "", "HEAD"];
  const changed = before ? execFileSync("git", asked, { encoding: "utf8" }) : "";
  const { pieces, site } = touched(changed.split("\0").filter(Boolean));
  console.log(`pieces=${pieces}\nsite=${site}`);
}
