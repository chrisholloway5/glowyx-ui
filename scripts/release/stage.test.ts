import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = join(import.meta.dirname, "stage.ts");
const hash = (name: string, text: string, encoding: "hex" | "base64") =>
  createHash(name).update(text).digest(encoding);
const integrityOf = (text: string) => `sha512-${hash("sha512", text, "base64")}`;

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "glowyx-stage-"));
  // A stand-in for npm. It says that it is new enough, writes down what it was asked to do, and prints
  // a line for each file of a large package.
  writeFileSync(
    join(folder, "npm.mjs"),
    `import { writeFileSync } from "node:fs";
const args = process.argv.slice(2);
if (args[0] === "--version") console.log("11.21.3");
else {
  writeFileSync(${JSON.stringify(join(folder, "asked.json"))}, JSON.stringify(args));
  console.error("npm notice 1.2kB dist/button.js\\n".repeat(50_000));
  console.log("+ glowyx-ui@0.1.0 (staged with id 1234-5678)");
}
`,
  );
  writeFileSync(join(folder, "npm.cmd"), '@node "%~dp0npm.mjs" %*\r\n');
  writeFileSync(join(folder, "npm"), '#!/bin/sh\nexec node "$(dirname "$0")/npm.mjs" "$@"\n', {
    mode: 0o755,
  });
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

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

function run(...args: string[]) {
  const { PATH, Path, ...rest } = process.env;
  const env = {
    ...rest,
    PATH: `${folder}${delimiter}${PATH ?? Path}`,
    GITHUB_OUTPUT: join(folder, "output"),
    GITHUB_STEP_SUMMARY: join(folder, "summary"),
  };
  const { status } = spawnSync(process.execPath, [script, folder, ...args], {
    env,
    stdio: "ignore",
  });
  const read = (name: string) =>
    existsSync(join(folder, name)) ? readFileSync(join(folder, name), "utf8") : "";
  const asked = read("asked.json");
  return {
    status,
    output: read("output"),
    summary: read("summary"),
    asked: asked && JSON.parse(asked),
  };
}

const expected = ["--tag=v0.1.0", `--integrity=${integrityOf("the package")}`];

describe("stage.ts", () => {
  it("without --stage, describes the file and hands on its checksum", () => {
    pack("the package");
    const { status, output, summary, asked } = run();
    expect(status).toBe(0);
    expect(output).toBe(`integrity=${integrityOf("the package")}\n`);
    expect(summary).toContain(hash("sha1", "the package", "hex"));
    expect(asked).toBe("");
  });

  it("stages the file, and never publishes it, so that only the owner can", () => {
    pack("the package");
    const { status, summary, asked } = run("--stage", ...expected);
    expect(status).toBe(0);
    expect(asked.slice(0, 2)).toEqual(["stage", "publish"]);
    expect(asked[2]).toBe(join(folder, "glowyx-ui-0.1.0.tgz"));
    expect(summary).toContain("npm stage approve 1234-5678");
  });

  it("refuses another file, even one that its own pack.json describes", () => {
    pack("something else");
    const { status, summary, asked } = run("--stage", ...expected);
    expect(status).toBe(1);
    expect(summary).toContain("isn't the file that was checked");
    expect(asked).toBe("");
  });

  it("refuses to stage without the checksum of the checked file", () => {
    pack("the package");
    const { status, asked } = run("--stage", "--tag=v0.1.0", "--integrity=");
    expect(status).toBe(1);
    expect(asked).toBe("");
  });

  it.each([{ version: "9.9.9" }, { name: "other" }])("refuses a pack.json with %j", (changes) => {
    pack("the package", changes);
    const { status, asked } = run("--stage", ...expected);
    expect(status).toBe(1);
    expect(asked).toBe("");
  });

  it("works out the SHASUM from the file, not from pack.json", () => {
    pack("the package", { shasum: "0000" });
    const { summary } = run("--stage", ...expected);
    expect(summary).toContain(hash("sha1", "the package", "hex"));
    expect(summary).not.toContain("0000");
  });
});
