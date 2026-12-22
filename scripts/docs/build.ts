/**
 * Builds the docs site end to end: the package, the registry into apps/docs/public/r,
 * then the static Next.js export in apps/docs/out. Environment:
 *   DOCS_BASE_PATH     URL prefix of the site, e.g. "/glowyx-ui" on GitHub Pages (default "")
 *   REGISTRY_BASE_URL  absolute URL the registry items point at (default http://localhost:4320)
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { flattenSegmentDirs } from "./flatten-segments.ts";

const repo = join(import.meta.dirname, "..", "..");
const registryBaseUrl = process.env.REGISTRY_BASE_URL ?? "http://localhost:4320";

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

const flattened = await flattenSegmentDirs(join(repo, "apps", "docs", "out"));
if (flattened > 0) console.log(`\nflattened ${flattened} prefetch segment files`);
