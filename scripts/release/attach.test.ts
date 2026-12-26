import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runJob } from "./run-job.ts";

let temp: string;
beforeEach(() => {
  temp = mkdtempSync(join(tmpdir(), "glowyx-attach-"));
  mkdirSync(join(temp, "files"));
  writeFileSync(join(temp, "files", "glowyx-ui-0.3.0.tgz"), "the package");
  writeFileSync(join(temp, "files", "attestation.json"), "its provenance");
  writeFileSync(join(temp, "release"), "497");
  writeFileSync(join(temp, "commit"), "abc123");
  // A stand-in for gh. It writes down what it was asked to do and which files lay there. The files
  // release and commit say what GitHub has under the tag now, and without them it finds nothing. With
  // a file named refusal beside it, it finds the provenance wrong.
  writeFileSync(
    join(temp, "gh"),
    `#!/bin/sh
echo "$@" >> "$RUNNER_TEMP/asked"
ls >> "$RUNNER_TEMP/lay"
case "$1 $2" in
  "attestation verify") [ ! -e "$RUNNER_TEMP/refusal" ] ;;
  "api repos/chrisholloway5/glowyx-ui/releases/tags/v0.3.0") cat "$RUNNER_TEMP/release" ;;
  "api repos/chrisholloway5/glowyx-ui/commits/tags/v0.3.0") cat "$RUNNER_TEMP/commit" ;;
  "release upload") ;;
  *) exit 1 ;;
esac
`,
    { mode: 0o755 },
  );
});
afterEach(() => rmSync(temp, { recursive: true, force: true }));

function attachJob() {
  const { PATH, Path, ...rest } = process.env;
  const outcomes = runJob(
    "attach",
    {
      "github.token": "a token",
      "github.event.release.id": "497",
      "github.event.release.tag_name": "v0.3.0",
      "needs.pack.outputs.file": "glowyx-ui-0.3.0.tgz",
      "runner.temp": temp,
    },
    {
      ...rest,
      PATH: `${temp}${delimiter}${PATH ?? Path}`,
      RUNNER_TEMP: temp,
      GITHUB_REPOSITORY: "chrisholloway5/glowyx-ui",
      GITHUB_SHA: "abc123",
      GITHUB_OUTPUT: join(temp, "output"),
    },
  );
  const lines = (name: string) => readFileSync(join(temp, name), "utf8").trim().split("\n");
  return { outcomes, asked: lines("asked"), lay: lines("lay") };
}

describe("release.yml's attach job", () => {
  const file = "glowyx-ui-0.3.0.tgz";
  const provenance = `${file}.intoto.jsonl`;
  const uploads = (asked: string[]) => asked.filter((line) => line.startsWith("release upload"));

  it("adds the file and its provenance to the release, under the names that Scorecard looks for", () => {
    const { outcomes, asked, lay } = attachJob();
    expect(outcomes).toEqual(["success"]);
    expect(uploads(asked)).toEqual([
      `release upload v0.3.0 ${file} ${provenance} --clobber --repo chrisholloway5/glowyx-ui`,
    ]);
    expect(asked.at(-1)).toBe(uploads(asked)[0]);
    expect(lay.slice(-2)).toEqual([file, provenance]);
    expect(readFileSync(join(temp, "files", provenance), "utf8")).toBe("its provenance");
  });

  it("first checks that this workflow signed this file, at this tag and this commit", () => {
    const [check] = attachJob().asked;
    expect(check).toBe(
      [
        `attestation verify ${file} --bundle ${provenance} --repo chrisholloway5/glowyx-ui`,
        "--signer-workflow chrisholloway5/glowyx-ui/.github/workflows/release.yml",
        "--source-ref refs/tags/v0.3.0 --source-digest abc123",
      ].join(" "),
    );
  });

  it("adds nothing when the provenance is wrong", () => {
    writeFileSync(join(temp, "refusal"), "");
    const { outcomes, asked } = attachJob();
    expect(outcomes).toEqual(["failure"]);
    expect(asked).toHaveLength(1);
  });

  // The owner can delete a release and its tag, and publish the same version again from a commit with a
  // fix. Whoever then runs the old run again must not put its file in the place of the new one.
  it.each([
    ["another release has the tag now", "release", "498"],
    ["the tag is on another commit now", "commit", "def456"],
  ])("adds nothing when %s", (_, name, now) => {
    writeFileSync(join(temp, name), now);
    const { outcomes, asked } = attachJob();
    expect(outcomes).toEqual(["failure"]);
    expect(uploads(asked)).toEqual([]);
  });

  it.each(["release", "commit"])("adds nothing when GitHub finds no %s for the tag", (name) => {
    rmSync(join(temp, name));
    const { outcomes, asked } = attachJob();
    expect(outcomes).toEqual(["failure"]);
    expect(uploads(asked)).toEqual([]);
  });
});
