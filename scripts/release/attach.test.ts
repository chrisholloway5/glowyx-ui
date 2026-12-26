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
  // A stand-in for gh. It writes down what it was asked to do and which files lay there, and with a
  // file named refusal beside it, it finds the provenance wrong.
  writeFileSync(
    join(temp, "gh"),
    `#!/bin/sh
echo "$@" >> "$RUNNER_TEMP/asked"
ls >> "$RUNNER_TEMP/lay"
[ "$1" != attestation ] || [ ! -e "$RUNNER_TEMP/refusal" ]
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

  it("adds the file and its provenance to the release, under the names that Scorecard looks for", () => {
    const { outcomes, asked, lay } = attachJob();
    expect(outcomes).toEqual(["success"]);
    expect(asked[1]).toBe(
      `release upload v0.3.0 ${file} ${provenance} --clobber --repo chrisholloway5/glowyx-ui`,
    );
    expect(asked).toHaveLength(2);
    expect(lay).toEqual([file, provenance, file, provenance]);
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
});
