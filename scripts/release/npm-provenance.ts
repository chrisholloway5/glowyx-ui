/**
 * Prints npm's signed record of where a version was built, for the file that npm hands out. A GitHub
 * Release without files gets them this way.
 *
 * `node scripts/release/npm-provenance.ts <glowyx-ui-0.2.1.tgz>`, with a file from `npm pack`.
 * docs/releasing.md has the steps.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { npmProvenance } from "./release.ts";

function stop(why: string): never {
  console.error(why);
  process.exit(1);
}

const [file = ""] = process.argv.slice(2);
const [, version] = /^glowyx-ui-(\d+\.\d+\.\d+)\.tgz$/.exec(basename(file)) ?? [];
if (!version) stop("Name the file that npm pack fetched, such as glowyx-ui-0.2.1.tgz.");
const sha512 = createHash("sha512").update(readFileSync(file)).digest("hex");

const answer = await fetch(`https://registry.npmjs.org/-/npm/v1/attestations/glowyx-ui@${version}`);
if (!answer.ok) stop(`npm has no provenance for ${version}: it answered ${answer.status}.`);
const provenance = npmProvenance(await answer.json(), sha512);
if (!provenance) stop(`npm's provenance for ${version} is for another file than this one.`);
process.stdout.write(provenance);
