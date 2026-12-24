/**
 * Stages the checked package on npm, where the owner approves it. It never publishes.
 *
 * `node scripts/release/stage.ts <folder>`, with the folder `package:check -- --out` filled,
 * stages nothing: it describes the file and hands on its checksum. Then, in another job,
 * `... <folder> --stage --tag=v0.1.0 --integrity=<that checksum>` stages that file and no other.
 *
 * It runs where npm trusts the workflow, so it uses nothing but Node and npm.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fail, setOutput, summarize } from "./github.ts";
import {
  explainFailure,
  type Packed,
  packedTable,
  stagedSummary,
  supportsStaging,
} from "./release.ts";

const { values, positionals } = parseArgs({
  options: {
    stage: { type: "boolean" },
    tag: { type: "string" },
    integrity: { type: "string" },
  },
  allowPositionals: true,
});
const folder = resolve(positionals[0] ?? ".");

function npm(...args: string[]) {
  return spawnSync("npm", args, {
    encoding: "utf8",
    shell: process.platform === "win32",
    // npm prints a line for each file. Node stops a program that prints more than this.
    maxBuffer: 2 ** 26,
  });
}

const described: Packed = JSON.parse(readFileSync(join(folder, "pack.json"), "utf8"));
const tarball = join(folder, described.filename);
const bytes = readFileSync(tarball);
// The checksums come from the file itself: pack.json travels with it, so it proves nothing.
const packed: Packed = {
  ...described,
  size: bytes.length,
  shasum: createHash("sha1").update(bytes).digest("hex"),
  integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
};

if (!values.stage) {
  setOutput("integrity", packed.integrity);
  summarize(
    `## glowyx-ui ${packed.version} is packed and checked\n\nThis is the file that a release stages on npm.\n\n${packedTable(packed)}`,
  );
  process.exit();
}

const { name, version, integrity } = packed;
if (integrity !== values.integrity || name !== "glowyx-ui" || `v${version}` !== values.tag) {
  fail(
    `## ${packed.filename} isn't the file that was checked\n\nNothing was staged. Run the whole workflow again. If this comes back, find out what changed the file before you release anything.`,
  );
}

const npmVersion = npm("--version").stdout.trim();
if (!supportsStaging(npmVersion)) {
  fail(`## npm ${npmVersion} is too old\n\nNothing was staged. Staging needs npm 11.15 or later.`);
}

// npm says why it refused a trusted publisher only when it is told to be verbose.
const stage = npm("stage", "publish", tarball, "--loglevel=verbose");
process.stdout.write(stage.stdout);
process.stderr.write(stage.stderr);
if (stage.status !== 0) fail(explainFailure(stage.stderr, version));
summarize(stagedSummary(packed, /staged with id ([\w-]+)/.exec(stage.stdout)?.[1]));
