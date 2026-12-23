/**
 * The release workflow's first step: may this commit be released?
 * `node scripts/release/check.ts --tag=v0.1.0`, or no tag for a rehearsal.
 *
 * Sets two outputs: `build` (go on to the tests and the packing) and `stage` (then stage it).
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { parseArgs } from "node:util";
import { setOutput, summarize } from "./github.ts";
import { releaseProblems } from "./release.ts";

const root = join(import.meta.dirname, "..", "..");
const { values } = parseArgs({ options: { tag: { type: "string" } } });
const tag = values.tag || undefined;

function isOnMain(): boolean {
  const args = ["merge-base", "--is-ancestor", "HEAD", "origin/main"];
  const git = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  // 0 is yes and 1 is no. Anything else means git couldn't tell.
  if (git.status !== 0 && git.status !== 1) throw new Error(`git: ${git.stderr}`);
  return git.status === 0;
}

async function isOnNpm(version: string): Promise<boolean> {
  const url = `https://registry.npmjs.org/glowyx-ui/${version}`;
  let answer = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { status } = await fetch(url);
      if (status === 200) return true;
      if (status === 404) return false;
      answer = `status ${status}`;
    } catch (error) {
      answer = String(error);
    }
    await setTimeout(attempt * 1000);
  }
  throw new Error(
    `npm didn't say whether it has glowyx-ui ${version} (${answer}). Try again later.`,
  );
}

const ui = join(root, "packages", "ui");
const { version } = JSON.parse(readFileSync(join(ui, "package.json"), "utf8")) as {
  version: string;
};
const changelog = readFileSync(join(ui, "CHANGELOG.md"), "utf8");
const problems = releaseProblems({ tag, version, changelog, onMain: isOnMain() });

if (problems.length > 0) {
  const list = problems.map((problem) => `- ${problem}`).join("\n");
  summarize(
    `## This can't be released\n\n${list}\n\nNothing was staged. docs/releasing.md has the steps.`,
  );
  process.exit(1);
}

const published = await isOnNpm(version);
if (published) {
  const next = tag ? "There is nothing to do." : "A real release would stop here.";
  summarize(`## npm already has glowyx-ui ${version}\n\n${next}`);
} else {
  summarize(
    tag
      ? `glowyx-ui ${version}: the tag, the version, the changelog and main agree.`
      : `Rehearsal for glowyx-ui ${version}: the version, the changelog and main agree. Nothing will be staged.`,
  );
}
setOutput("build", !tag || !published);
setOutput("stage", Boolean(tag) && !published);
