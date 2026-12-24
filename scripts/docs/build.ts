/**
 * Builds the docs site end to end: the package, the registry into apps/docs/public/r, the other
 * files beside it, then the static Next.js export in apps/docs/out. Environment:
 *   DOCS_BASE_PATH     URL prefix of the site, e.g. "/glowyx-ui" on GitHub Pages (default "")
 *   REGISTRY_BASE_URL  absolute URL the registry items point at (default http://localhost:4320)
 *   NPM_VERSION, NPM_EXPORTS  what npm has today (scripts/docs/ask-npm.ts); without them, everything
 * The address must end in the base path, and be the site's own unless it is on this machine. The
 * result is checked for dead links, double titles, files from other hosts and localhost, and each page
 * for what search engines and chats look for.
 * What the site weighs is another question: scripts/docs/limits.ts. Pictures aren't taken here, and
 * where one is missing the site shows an empty plate: npm run docs:pictures takes them.
 */
import { spawnSync } from "node:child_process";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";
import { blockFiles, loadLibrary } from "../items/library.ts";
import { siteProblems, siteSettings } from "./deployed.ts";
import { foundProblems } from "./found.ts";
import { guideTwins } from "./guide-twins.ts";
import { madeUpLinks } from "./made-up-links.ts";
import { removeSegments } from "./remove-segments.ts";
import { writeShares } from "./share.ts";

const repo = join(import.meta.dirname, "..", "..");
const out = join(repo, "apps", "docs", "out");
const settings = siteSettings(process.env, SITE_URL);

function run(command: string, args: string[]): void {
  console.log(`\n$ ${command} ${args.join(" ")}`);
  // npm is a .cmd shim on Windows, which only starts through a shell.
  const result = spawnSync(command, args, {
    cwd: repo,
    stdio: "inherit",
    shell: process.platform === "win32" && command === "npm",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("npm", ["run", "build"]);
run(process.execPath, [
  join(repo, "scripts", "registry", "build.ts"),
  "--base-url",
  settings.registryBaseUrl,
  "--out",
  "apps/docs/public",
]);
run(process.execPath, [join(repo, "scripts", "docs", "write-assets.ts")]);
const library = await loadLibrary();
// From the pictures that are there, so after them; without one a page has the site's own image.
const shares = await writeShares(library.items);
console.log(`share images: ${shares.written} drawn, ${shares.removed} removed`);
run("npm", ["run", "build", "-w", "docs"]);
// Out of the finished pages, so after them.
console.log(`\nguides as Markdown: ${await guideTwins(out)}`);

const { files, bytes } = await removeSegments(out);
console.log(`\nremoved ${files} files that no link fetches, ${(bytes / 1e6).toFixed(1)} MB`);

// What the pictures were made of, for the next run of their scripts.
for (const folder of ["pictures", "share"]) {
  await rm(join(out, folder, "made.json"), { force: true });
}

const sourcesOf = (item: Item) =>
  item.kind === "block"
    ? blockFiles(library, item.id)
    : ("examples" in item ? item.examples : []).map((id) => `apps/docs/src/examples/${id}.tsx`);
const madeUp = madeUpLinks(library.items, (item) => sourcesOf(item).map(library.read));
const problems = [...(await siteProblems(out, settings, madeUp)), ...(await foundProblems(out))];
if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
