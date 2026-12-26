/**
 * What the release workflow does before and after it stages the package on npm. The staging is a
 * command in release.yml itself, where everybody can see it.
 *
 * `node scripts/release/stage.ts <folder>`, with the folder `package:check -- --out` filled,
 * describes the file and hands on its name and checksums. Then, in another job:
 * - `... <folder> --check --tag=v0.1.0 --integrity=<its checksum>` lets that file through and no
 *   other, and hands on where it is.
 * - `... <folder> --said=<file with npm's output> --outcome=success` puts what npm said, or why the
 *   staging failed, into plain words.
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
    check: { type: "boolean" },
    tag: { type: "string" },
    integrity: { type: "string" },
    said: { type: "string" },
    outcome: { type: "string" },
  },
  allowPositionals: true,
});
const folder = resolve(positionals[0] ?? ".");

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

if (values.check) check();
else if (values.said !== undefined) report(readFileSync(values.said, "utf8"));
else describe();

function describe() {
  setOutput("file", packed.filename);
  // The provenance names the file by this one, as GitHub looks it up.
  setOutput("digest", `sha256:${createHash("sha256").update(bytes).digest("hex")}`);
  setOutput("integrity", packed.integrity);
  summarize(
    `## glowyx-ui ${packed.version} is packed and checked\n\nThis is the file that a release stages on npm.\n\n${packedTable(packed)}`,
  );
}

/** Everything that has to be right before npm gets the file. */
function check() {
  const { name, version, filename, integrity } = packed;
  if (
    integrity !== values.integrity ||
    name !== "glowyx-ui" ||
    `v${version}` !== values.tag ||
    filename !== `glowyx-ui-${version}.tgz`
  ) {
    fail(
      `## ${filename} isn't the file that was checked\n\nNothing was staged. Run the whole workflow again. If this comes back, find out what changed the file before you release anything.`,
    );
  }
  const npm = spawnSync("npm", ["--version"], {
    encoding: "utf8",
    shell: process.platform === "win32",
  }).stdout.trim();
  if (!supportsStaging(npm)) {
    fail(`## npm ${npm} is too old\n\nNothing was staged. Staging needs npm 11.15 or later.`);
  }
  setOutput("tarball", tarball);
}

/** What came of it. If it isn't known to have worked, it failed. */
function report(said: string) {
  if (values.outcome !== "success") fail(explainFailure(said, packed.version));
  summarize(stagedSummary(packed, /staged with id ([\w-]+)/.exec(said)?.[1]));
}
