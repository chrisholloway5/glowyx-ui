/**
 * Stages the checked package on npm, where the owner approves it. It never publishes.
 * `node scripts/release/stage.ts <folder> --stage`, with the folder `package:check -- --out`
 * filled. Without --stage it is a rehearsal: it checks the file and says what it would stage.
 *
 * It runs where npm trusts the workflow, so it uses nothing but Node and npm.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { summarize } from "./github.ts";
import {
  explainFailure,
  type Packed,
  packedTable,
  stagedSummary,
  supportsStaging,
} from "./release.ts";

const { values, positionals } = parseArgs({
  options: { stage: { type: "boolean" } },
  allowPositionals: true,
});
const folder = resolve(positionals[0] ?? ".");

function npm(...args: string[]) {
  return spawnSync("npm", args, { encoding: "utf8", shell: process.platform === "win32" });
}

function fail(markdown: string): never {
  summarize(markdown);
  process.exit(1);
}

const packed: Packed = JSON.parse(readFileSync(join(folder, "pack.json"), "utf8"));
const tarball = join(folder, packed.filename);
const integrity = `sha512-${createHash("sha512").update(readFileSync(tarball)).digest("base64")}`;
if (integrity !== packed.integrity) {
  fail(
    `## ${packed.filename} isn't the file that was checked\n\nNothing was staged. Run the whole workflow again.`,
  );
}

if (!values.stage) {
  summarize(
    `## Rehearsal: glowyx-ui ${packed.version} is ready\n\nNothing was staged. A release would stage this:\n\n${packedTable(packed)}`,
  );
  process.exit();
}

const npmVersion = npm("--version").stdout.trim();
if (!supportsStaging(npmVersion)) {
  fail(`## npm ${npmVersion} is too old\n\nNothing was staged. Staging needs npm 11.15 or later.`);
}

// npm says why it refused a trusted publisher only when it is told to be verbose.
const stage = npm("stage", "publish", tarball, "--loglevel=verbose");
process.stdout.write(stage.stdout);
process.stderr.write(stage.stderr);
if (stage.status !== 0) fail(explainFailure(stage.stderr, packed.version));
summarize(stagedSummary(packed, /staged with id ([\w-]+)/.exec(stage.stdout)?.[1]));
