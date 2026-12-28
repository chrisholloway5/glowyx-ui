/**
 * Builds the docs site end to end: the package, the registry into apps/docs/public/r, the other
 * files beside it, the whole templates as sites of their own, then the static Next.js export in
 * apps/docs/out, into which those go. Environment:
 *   DOCS_BASE_PATH     URL prefix of the site (default "": the site has an address of its own)
 *   REGISTRY_BASE_URL  absolute URL the registry items point at (default http://localhost:4320)
 *   NPM_VERSION, NPM_EXPORTS  what npm has today (scripts/docs/ask-npm.ts); without them, everything
 *   NEXT_PUBLIC_LIVE_URL  a second address, like https://live.glowyx-ui.com, for the live templates and
 *                      files that pages fetch (docs/addresses.md); without it, one address has everything.
 *                      What goes there is in apps/docs/out-live afterwards
 * The address must end in the base path, and be the site's own unless it is on this machine. The
 * result is checked for dead links, missing code, double titles, files from other hosts and localhost,
 * and each page for what search engines and chats look for, and for what our own search leads to.
 * What the site weighs is another question: scripts/docs/limits.ts. Pictures aren't taken here, and
 * where one is missing the site shows an empty plate: npm run docs:pictures takes them.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";
import { blockFiles, loadLibrary } from "../items/library.ts";
import { templatesIn } from "../templates/files.ts";
import { dataOnce } from "./data-once.ts";
import { siteProblems, siteSettings } from "./deployed.ts";
import { foundProblems } from "./found.ts";
import { guideTwins } from "./guide-twins.ts";
import { buildLive, putLive, putZips } from "./live-templates.ts";
import { madeUpLinks, sectionsOn } from "./made-up-links.ts";
import { places, splitOff } from "./other-addresses.ts";
import { removeSegments } from "./remove-segments.ts";
import { searchProblems } from "./search-links.ts";
import { writeShares } from "./share.ts";

const repo = join(import.meta.dirname, "..", "..");
const out = join(repo, "apps", "docs", "out");
const settings = siteSettings(process.env, SITE_URL);
const others = places(out);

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
// The site's own build writes these lists too, but words.json is made of one of them, and a fresh checkout has none.
run(process.execPath, [join(repo, "scripts", "docs", "write-pages.ts")]);
run(process.execPath, [join(repo, "scripts", "docs", "write-assets.ts")]);
const library = await loadLibrary();
// Each template is a site of its own. They come first, because a mistake in one shows sooner than in ours.
const templates = templatesIn(library);
const began = performance.now();
const built = await buildLive(library, templates);
console.log(
  `\ntemplates: ${built.length} of ${templates.length} built in ${((performance.now() - began) / 1000).toFixed(1)} s`,
);
// From the pictures that are there, so after them; without one a page has the site's own image.
const shares = await writeShares(library.items);
console.log(`share images: ${shares.written} drawn, ${shares.removed} removed`);
run("npm", ["run", "build", "-w", "docs"]);
// Out of the finished pages, so after them.
console.log(`\nguides as Markdown: ${await guideTwins(out)}`);

putLive(out, templates);
// After the templates are in, because their links fetch nothing ahead either.
const { files, bytes } = await removeSegments(out);
console.log(`\nremoved ${files} files that no link fetches, ${(bytes / 1e6).toFixed(1)} MB`);
const once = await dataOnce(out);
console.log(
  `took the data out of ${once.pages} pages that fetch it, ${(once.bytes / 1e6).toFixed(1)} MB`,
);
const zipped = putZips(out, templates);
console.log(`templates: ${templates.length} live, ${zipped.length} to download`);

// What the pictures were made of, for the next run of their scripts.
for (const folder of ["pictures", "share"]) {
  await rm(join(out, folder, "made.json"), { force: true });
}

for (const [name, count] of await splitOff(out, others))
  console.log(`address "${name}": ${count} files`);

const examplesOf = (item: Item) => [
  ...("examples" in item ? item.examples : []).map((id) => `apps/docs/src/examples/${id}.tsx`),
  // The panel is made of the entry's usage as well (scripts/docs/panels.ts).
  ...[`apps/docs/src/generated/panels/${item.id}.tsx`].filter((path) =>
    existsSync(join(repo, path)),
  ),
];
/** A section's own files, and those of all that its stage draws around it. */
const filesOf = (id: string) => {
  const stage = `apps/docs/src/stages/${id}.tsx`;
  if (!existsSync(join(repo, stage))) return blockFiles(library, id);
  const drawn = new Set([id, ...sectionsOn(library.read(stage))]);
  return [stage, ...[...drawn].flatMap((one) => blockFiles(library, one))];
};
const madeUp = madeUpLinks(library.items, (item) =>
  (item.kind === "block" ? filesOf(item.id) : examplesOf(item)).map(library.read),
);
// The table of props leads to a control, and the panel unfolds the part that it stands in.
const allowed = (page: string) => [...madeUp(page), /^#control-/];
const problems = [
  // Then Next.js writes one of the two in another way, and the site would be a sixth heavier.
  ...once.apart.map((page) => `${page} holds other data than its index.txt`),
  ...(await siteProblems(out, settings, allowed, others)),
  ...(await foundProblems(out)),
  ...(await searchProblems(out)),
];
if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
