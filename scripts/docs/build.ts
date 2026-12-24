/**
 * Builds the docs site end to end: the package, the registry into apps/docs/public/r,
 * then the static Next.js export in apps/docs/out. Environment:
 *   DOCS_BASE_PATH     URL prefix of the site, e.g. "/glowyx-ui" (default "": the site has an address of its own)
 *   REGISTRY_BASE_URL  absolute URL the registry items point at (default http://localhost:4320)
 * With a base path, the address must end in it, and the result is checked for links outside the
 * path and for localhost. Every build is checked for its weight, and for the code its pages link to.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { missingCode, siteProblems, siteSettings } from "./deployed.ts";
import { flattenSegmentDirs } from "./flatten-segments.ts";
import { siteWeight, weightProblems } from "./weight.ts";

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
run("npm", ["run", "build", "-w", "docs"]);

const flattened = await flattenSegmentDirs(out);
if (flattened > 0) console.log(`\nflattened ${flattened} prefetch segment files`);

const weight = await siteWeight(out);
console.log(`\n${(weight.total / 1e6).toFixed(1)} MB for ${weight.pieces.size} pieces`);

const problems = [
  ...(await siteProblems(out, { basePath, registryBaseUrl })),
  ...(await missingCode(out, basePath)),
  ...weightProblems(weight),
];
if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
