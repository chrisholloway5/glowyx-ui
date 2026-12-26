import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = join(import.meta.dirname, "github-packages.ts");

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "glowyx-packages-test-"));
  mkdirSync(join(folder, "package"));
  writeFileSync(
    join(folder, "package", "package.json"),
    JSON.stringify({ name: "glowyx-ui", version: "0.2.1", type: "module", files: ["dist"] }),
  );
  writeFileSync(join(folder, "package", "README.md"), "# Glowyx UI\n");
  spawnSync("tar", ["-czf", "glowyx-ui-0.2.1.tgz", "package"], { cwd: folder });
  // A stand-in for npm. GitHub's list is the file "there", and what is published is written down.
  writeFileSync(
    join(folder, "npm.mjs"),
    `import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const here = import.meta.dirname;
const [command, ...rest] = process.argv.slice(2);
if (command === "pack") {
  if (existsSync(join(here, "down"))) {
    console.error("npm error code E503");
    process.exit(1);
  }
  copyFileSync(join(here, "glowyx-ui-0.2.1.tgz"), "glowyx-ui-0.2.1.tgz");
  console.log(JSON.stringify([{ version: "0.2.1", filename: "glowyx-ui-0.2.1.tgz" }]));
} else if (command === "view") {
  if (!existsSync(join(here, "there"))) process.exit(1);
  console.log("0.2.1");
} else {
  const read = (name) => readFileSync(join("package", name), "utf8");
  const all = { asked: [command, ...rest], manifest: JSON.parse(read("package.json")), readme: read("README.md") };
  writeFileSync(join(here, "published.json"), JSON.stringify(all));
}
`,
  );
  writeFileSync(join(folder, "npm.cmd"), '@node "%~dp0npm.mjs" %*\r\n');
  writeFileSync(join(folder, "npm"), '#!/bin/sh\nexec node "$(dirname "$0")/npm.mjs" "$@"\n', {
    mode: 0o755,
  });
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

function run() {
  const { PATH, Path, ...rest } = process.env;
  const { status } = spawnSync(process.execPath, [script], {
    env: {
      ...rest,
      PATH: `${folder}${delimiter}${PATH ?? Path}`,
      GITHUB_STEP_SUMMARY: join(folder, "summary"),
    },
    stdio: "ignore",
  });
  const published = join(folder, "published.json");
  return {
    status,
    summary: readFileSync(join(folder, "summary"), "utf8"),
    published: existsSync(published) && JSON.parse(readFileSync(published, "utf8")),
  };
}

describe("github-packages.ts", () => {
  it("hands GitHub the package from npm under the owner's name, and nothing to npm", () => {
    const { status, summary, published } = run();
    expect(status).toBe(0);
    expect(published.asked).toEqual([
      "publish",
      "./package",
      "--ignore-scripts",
      "--access=public",
      "--registry=https://npm.pkg.github.com",
    ]);
    expect(published.manifest).toEqual({
      name: "@chrisholloway5/glowyx-ui",
      version: "0.2.1",
      type: "module",
      files: ["dist"],
    });
    expect(summary).toContain("GitHub has glowyx-ui 0.2.1 now");
  });

  it("says in the copy's README where to install it from, and keeps the rest", () => {
    const { readme } = run().published;
    expect(readme).toMatch(
      /^> This is a copy of .+npmjs\.com\/package\/glowyx-ui.+\n\n# Glowyx UI\n$/,
    );
  });

  it("leaves a version alone that GitHub has already", () => {
    writeFileSync(join(folder, "there"), "");
    const { status, summary, published } = run();
    expect(status).toBe(0);
    expect(published).toBe(false);
    expect(summary).toContain("There is nothing to do");
  });

  it("publishes nothing when npm doesn't answer, and says so", () => {
    writeFileSync(join(folder, "down"), "");
    const { status, summary, published } = run();
    expect(status).toBe(1);
    expect(published).toBe(false);
    expect(summary).toContain("E503");
  });
});
