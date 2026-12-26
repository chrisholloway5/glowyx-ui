/**
 * Puts a copy of the newest public version into GitHub's own list of packages, which the repository's
 * page shows. GitHub takes only names that begin with the owner's.
 *
 * `node scripts/release/github-packages.ts`, with a token for npm.pkg.github.com in npm's settings.
 * It copies what npm hands out to everybody, so nothing gets there that the owner hasn't approved.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fail, summarize } from "./github.ts";

const source = "glowyx-ui";
const copy = `@chrisholloway5/${source}`;
const github = "https://npm.pkg.github.com";
const page = `https://github.com/chrisholloway5/${source}/pkgs/npm/${source}`;

const folder = mkdtempSync(join(tmpdir(), "glowyx-packages-"));
process.on("exit", () => rmSync(folder, { recursive: true, force: true }));

function run(command: string, ...args: string[]) {
  return spawnSync(command, args, {
    cwd: folder,
    encoding: "utf8",
    shell: process.platform === "win32",
    maxBuffer: 2 ** 26,
  });
}

/** Runs it, or stops with what it said. */
function must(what: string, command: string, ...args: string[]): string {
  const { status, stdout, stderr } = run(command, ...args);
  if (status !== 0) {
    fail(
      `## ${what} didn't work\n\nGitHub's list is as it was, and so is npm. Choose **Re-run failed jobs** in a few minutes.\n\n\`\`\`text\n${stderr.trim().slice(-2000)}\n\`\`\``,
    );
  }
  return stdout;
}

// npm compares the file with its checksum.
const [packed] = JSON.parse(
  must(
    "Fetching the package from npm",
    "npm",
    "pack",
    `${source}@latest`,
    "--json",
    "--registry=https://registry.npmjs.org",
  ),
) as { version: string; filename: string }[];
if (!packed) fail(`## npm handed out no ${source}`);
const { version, filename } = packed;

if (run("npm", "view", `${copy}@${version}`, "version", `--registry=${github}`).stdout.trim()) {
  summarize(`## GitHub has ${source} ${version} already\n\nThere is nothing to do: ${page}`);
  process.exit();
}

must("Unpacking the package", "tar", "-xzf", filename);
const manifest = join(folder, "package", "package.json");
writeFileSync(
  manifest,
  JSON.stringify({ ...JSON.parse(readFileSync(manifest, "utf8")), name: copy }, null, 2),
);
const readme = join(folder, "package", "README.md");
writeFileSync(
  readme,
  `> This is a copy of [\`${source}\`](https://www.npmjs.com/package/${source}) from npm. Install that one: GitHub asks for a token, and the examples use its name.\n\n${readFileSync(readme, "utf8")}`,
);
must(
  "Handing the copy to GitHub",
  "npm",
  "publish",
  "./package",
  "--ignore-scripts",
  "--access=public",
  `--registry=${github}`,
);
summarize(`## GitHub has ${source} ${version} now\n\n${page}`);
