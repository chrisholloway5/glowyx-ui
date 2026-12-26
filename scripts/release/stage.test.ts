import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const script = join(import.meta.dirname, "stage.ts");
const hash = (name: string, text: string, encoding: "hex" | "base64") =>
  createHash(name).update(text).digest(encoding);
const integrityOf = (text: string) => `sha512-${hash("sha512", text, "base64")}`;

let temp: string;
let folder: string;
beforeEach(() => {
  temp = mkdtempSync(join(tmpdir(), "glowyx-stage-"));
  folder = join(temp, "package");
  mkdirSync(folder);
  // A stand-in for npm. It says that it is new enough, writes down what it was asked to do, and prints
  // a line for each file of a large package. With a file named refusal beside it, it fails with those words.
  writeFileSync(
    join(temp, "npm.mjs"),
    `import { existsSync, readFileSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2);
const [version, asked, refusal] = ${JSON.stringify(["version", "asked.json", "refusal"].map((name) => join(temp, name)))};
if (args[0] === "--version") console.log(existsSync(version) ? readFileSync(version, "utf8") : "11.21.3");
else {
  writeFileSync(asked, JSON.stringify(args));
  console.error("npm notice 1.2kB dist/button.js\\n".repeat(50_000));
  if (existsSync(refusal)) {
    console.error(readFileSync(refusal, "utf8"));
    process.exitCode = 1;
  } else console.log("+ glowyx-ui@0.1.0 (staged with id 1234-5678)");
}
`,
  );
  writeFileSync(join(temp, "npm.cmd"), '@node "%~dp0npm.mjs" %*\r\n');
  writeFileSync(join(temp, "npm"), '#!/bin/sh\nexec node "$(dirname "$0")/npm.mjs" "$@"\n', {
    mode: 0o755,
  });
});
afterEach(() => rmSync(temp, { recursive: true, force: true }));

/** Fills the folder as `package:check -- --out` does, for a tarball with this content. */
function pack(content: string, changes: object = {}) {
  writeFileSync(join(folder, "glowyx-ui-0.1.0.tgz"), content);
  const packed = {
    name: "glowyx-ui",
    version: "0.1.0",
    filename: "glowyx-ui-0.1.0.tgz",
    size: content.length,
    unpackedSize: 10,
    shasum: hash("sha1", content, "hex"),
    integrity: integrityOf(content),
    files: [{ path: "a" }],
    ...changes,
  };
  writeFileSync(join(folder, "pack.json"), JSON.stringify(packed));
}

/** What a command gets to work with on GitHub, and what it leaves there. */
function environment() {
  const { PATH, Path, ...rest } = process.env;
  return {
    ...rest,
    PATH: `${temp}${delimiter}${PATH ?? Path}`,
    RUNNER_TEMP: temp,
    GITHUB_OUTPUT: join(temp, "output"),
    GITHUB_STEP_SUMMARY: join(temp, "summary"),
  };
}
const left = (name: string) =>
  existsSync(join(temp, name)) ? readFileSync(join(temp, name), "utf8") : "";

function run(...args: string[]) {
  const { status } = spawnSync(process.execPath, [script, folder, ...args], {
    env: environment(),
    stdio: "ignore",
  });
  return { status, output: left("output"), summary: left("summary") };
}

const tarball = () => join(folder, "glowyx-ui-0.1.0.tgz");
const expected = ["--tag=v0.1.0", `--integrity=${integrityOf("the package")}`];

describe("stage.ts", () => {
  it("describes the file and hands on its checksum", () => {
    pack("the package");
    const { status, output, summary } = run();
    expect(status).toBe(0);
    expect(output).toBe(`integrity=${integrityOf("the package")}\n`);
    expect(summary).toContain(hash("sha1", "the package", "hex"));
  });

  it("--check lets the file through that was checked, and hands on where it is", () => {
    pack("the package");
    expect(run("--check", ...expected)).toEqual({
      status: 0,
      output: `tarball=${tarball()}\n`,
      summary: "",
    });
  });

  it("--check refuses another file, even one that its own pack.json describes", () => {
    pack("something else");
    const { status, output, summary } = run("--check", ...expected);
    expect(status).toBe(1);
    expect(output).toBe("");
    expect(summary).toContain("isn't the file that was checked");
  });

  it("--check refuses a file when nobody says which one was checked", () => {
    pack("the package");
    expect(run("--check", "--tag=v0.1.0", "--integrity=")).toMatchObject({ status: 1, output: "" });
  });

  it.each([{ version: "9.9.9" }, { name: "other" }, { filename: "pack.json" }])(
    "--check refuses a pack.json with %j",
    (changes) => {
      pack("the package", changes);
      expect(run("--check", ...expected)).toMatchObject({ status: 1, output: "" });
    },
  );

  it("--check refuses an npm that can't stage", () => {
    pack("the package");
    writeFileSync(join(temp, "version"), "11.14.9");
    const { status, output, summary } = run("--check", ...expected);
    expect(status).toBe(1);
    expect(output).toBe("");
    expect(summary).toContain("npm 11.14.9 is too old");
  });

  it("--said works out the SHASUM from the file, not from pack.json", () => {
    pack("the package", { shasum: "0000" });
    writeFileSync(join(temp, "npm.txt"), "");
    const { summary } = run(`--said=${join(temp, "npm.txt")}`, "--outcome=success");
    expect(summary).toContain(hash("sha1", "the package", "hex"));
    expect(summary).not.toContain("0000");
  });

  it.each(["failure", "cancelled", ""])("--said takes the outcome %j for a failure", (outcome) => {
    pack("the package");
    writeFileSync(join(temp, "npm.txt"), "npm error code ETIMEDOUT");
    const { status, summary } = run(`--said=${join(temp, "npm.txt")}`, `--outcome=${outcome}`);
    expect(status).toBe(1);
    expect(summary).toContain("npm error code ETIMEDOUT");
  });
});

/** The bash that GitHub's commands are for. On Windows the first one found may be another system's. */
function bash(): string {
  if (process.platform !== "win32") return "bash";
  const { stdout } = spawnSync("git", ["--exec-path"], { encoding: "utf8" });
  return join(stdout.trim(), "..", "..", "..", "bin", "bash.exe");
}

/** Runs the commands of release.yml's stage job as GitHub does, one after the other. */
function stageJob() {
  const workflow = readFileSync(join(root, ".github/workflows/release.yml"), "utf8");
  const [, job = ""] = workflow.split(/^ {2}stage:$/m);
  const known: Record<string, string> = {
    "github.event.release.tag_name": "v0.1.0",
    "needs.pack.outputs.integrity": integrityOf("the package"),
  };
  const outcomes: string[] = [];
  for (const step of job.split(/^ {2}(?=[\w-]+:$)/m)[0]?.split(/^ {6}- /m) ?? []) {
    const [, command] = /^ {8}run: (.+)$/m.exec(step) ?? [];
    if (!command) continue;
    const [, id = ""] = /^id: (.+)$/m.exec(step) ?? [];
    const [, condition] = /^ {8}if: (.+)$/m.exec(step) ?? [];
    if (condition) expect(condition).toContain("!cancelled() && steps.npm.outcome != 'skipped'");
    const runs = condition
      ? known["steps.npm.outcome"] !== "skipped"
      : !outcomes.includes("failure");
    let outcome = "skipped";
    if (runs) {
      const variables = Array.from(
        step.matchAll(/^ {10}(\w+): \$\{\{ (.+) \}\}$/gm),
        ([, name, value = ""]) => [name, known[value] ?? ""],
      );
      // These are the two ways GitHub starts bash: without a name, and with it.
      const options = step.includes("\n        shell: bash\n")
        ? ["--noprofile", "--norc", "-eo", "pipefail"]
        : ["-e"];
      const { status } = spawnSync(bash(), [...options, "-c", command], {
        cwd: root,
        env: { ...environment(), ...Object.fromEntries(variables) },
        stdio: "ignore",
      });
      outcome = status === 0 ? "success" : "failure";
    }
    outcomes.push(outcome);
    known[`steps.${id}.outcome`] = outcome;
    for (const [, name, value = ""] of left("output").matchAll(/^(\w+)=(.*)$/gm)) {
      known[`steps.${id}.outputs.${name}`] = value;
    }
    rmSync(join(temp, "output"), { force: true });
  }
  const asked = left("asked.json");
  return { outcomes, summary: left("summary"), asked: asked && JSON.parse(asked) };
}

describe("release.yml's stage job", () => {
  it("stages the file, and never publishes it, so that only the owner can", () => {
    pack("the package");
    const { outcomes, summary, asked } = stageJob();
    expect(outcomes).toEqual(["success", "success", "success"]);
    expect(asked).toEqual(["stage", "publish", tarball(), "--loglevel=verbose"]);
    expect(summary).toContain("npm stage approve 1234-5678");
  });

  it("asks npm for nothing when a check before it fails", () => {
    pack("something else");
    const { outcomes, summary, asked } = stageJob();
    expect(outcomes).toEqual(["failure", "skipped", "skipped"]);
    expect(asked).toBe("");
    expect(summary).toContain("isn't the file that was checked");
  });

  it("fails when npm does, and still says why", () => {
    pack("the package");
    writeFileSync(join(temp, "refusal"), "npm error code E409\nnpm error 409 Conflict");
    const { outcomes, summary } = stageJob();
    expect(outcomes).toEqual(["success", "failure", "failure"]);
    expect(summary).toContain("npm already has a glowyx-ui 0.1.0");
    expect(summary).toContain("npm error 409 Conflict");
  });
});
