/**
 * Builds the docs site end to end: the package, the registry into apps/docs/public/r, the other
 * files beside it, then the static Next.js export in apps/docs/out. Environment:
 *   DOCS_BASE_PATH     URL prefix of the site, e.g. "/glowyx-ui" on GitHub Pages (default "")
 *   REGISTRY_BASE_URL  absolute URL the registry items point at (default http://localhost:4320)
 * With a base path, the address must end in it, and the result is checked for links outside the
 * path and for localhost.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { blockFiles, loadLibrary } from "../items/library.ts";
import { siteProblems, siteSettings } from "./deployed.ts";
import { madeUpLinks } from "./made-up-links.ts";
import { removeSegments } from "./remove-segments.ts";

const repo = join(import.meta.dirname, "..", "..");
const out = join(repo, "apps", "docs", "out");
const { basePath, registryBaseUrl } = siteSettings(process.env);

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
  registryBaseUrl,
  "--out",
  "apps/docs/public",
]);
run(process.execPath, [join(repo, "scripts", "docs", "write-assets.ts")]);
run("npm", ["run", "build", "-w", "docs"]);

const { files, bytes } = await removeSegments(out);
console.log(`\nremoved ${files} files that no link fetches, ${(bytes / 1e6).toFixed(1)} MB`);

const library = await loadLibrary();
const sourcesOf = (item: Item) =>
  item.kind === "block"
    ? blockFiles(library, item.id)
    : ("examples" in item ? item.examples : []).map((id) => `apps/docs/src/examples/${id}.tsx`);
const madeUp = madeUpLinks(library.items, (item) => sourcesOf(item).map(library.read));
const problems = await siteProblems(out, basePath, madeUp);
if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
