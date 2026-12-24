/**
 * The release workflow's first step: may this commit be released?
 * `node scripts/release/check.ts --tag=v0.1.0`, or no tag for a rehearsal.
 *
 * Sets two outputs: `build` (go on to the tests and the packing) and `stage` (then stage it).
 */
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { parseArgs } from "node:util";
import { fail, setOutput, summarize } from "./github.ts";
import { releaseProblems } from "./release.ts";

const root = join(import.meta.dirname, "..", "..");
const { values } = parseArgs({ options: { tag: { type: "string" } } });
const tag = values.tag || undefined;

function isOnMain(): boolean {
  // The full name: a tag called origin/main would win over the short one.
  const args = ["merge-base", "--is-ancestor", "HEAD", "refs/remotes/origin/main"];
  const git = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  // 0 is yes and 1 is no. Anything else means git couldn't tell.
  if (git.status !== 0 && git.status !== 1) {
    fail(
      `## git couldn't tell whether this commit is on main\n\nNothing was staged. Choose **Re-run failed jobs**.\n\n\`\`\`text\n${git.stderr}\n\`\`\``,
    );
  }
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
  return fail(
    `## npm didn't answer\n\nIt didn't say whether it has glowyx-ui ${version} already (${answer}). Nothing was staged. Choose **Re-run failed jobs** in a few minutes.`,
  );
}

const ui = join(root, "packages", "ui");
const { version } = JSON.parse(readFileSync(join(ui, "package.json"), "utf8")) as {
  version: string;
};
const changelog = readFileSync(join(ui, "CHANGELOG.md"), "utf8");
const notes = readdirSync(join(root, ".changeset")).filter(
  (name) => name.endsWith(".md") && name !== "README.md",
);
const problems = releaseProblems({ tag, version, changelog, notes, onMain: isOnMain() });

if (problems.length > 0) {
  const list = problems.map((problem) => `- ${problem}`).join("\n");
  fail(
    `## This can't be released\n\n${list}\n\nNothing was staged. docs/releasing.md has the steps.`,
  );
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
