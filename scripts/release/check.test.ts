import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Every test starts Git several times, which takes long on a busy machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

// check.ts looks at the repository it is in, so each test runs a copy of it in a small one.
let repo: string;

function git(...args: string[]) {
  const who = ["-c", "user.name=test", "-c", "user.email=test@example.com"];
  const { status, stderr } = spawnSync("git", [...who, ...args], { cwd: repo, encoding: "utf8" });
  if (status !== 0) throw new Error(stderr);
}

function write(path: string, text: string) {
  mkdirSync(join(repo, path, ".."), { recursive: true });
  writeFileSync(join(repo, path), text);
}

function commit() {
  git("add", ".");
  git("commit", "-q", "--allow-empty", "--no-gpg-sign", "-m", "Change something");
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "glowyx-check-"));
  for (const name of ["check.ts", "github.ts", "release.ts"]) {
    cpSync(join(import.meta.dirname, name), join(repo, "scripts/release", name));
  }
  write("package.json", '{ "type": "module" }');
  write("packages/ui/package.json", '{ "version": "0.1.0" }');
  write("packages/ui/CHANGELOG.md", "# glowyx-ui\n\n## 0.1.0\n\n- Add Button.\n");
  write(".changeset/README.md", "# Changesets\n");
  git("init", "-q");
  commit();
  git("update-ref", "refs/remotes/origin/main", "HEAD");
});
afterEach(() => rmSync(repo, { recursive: true, force: true }));

/** Runs check.ts for v0.1.0, with a registry that always gives this status. No tag is a rehearsal. */
function check(npmStatus = 404, tag = "v0.1.0") {
  const registry = `globalThis.fetch = async () => ({ status: ${npmStatus} });`;
  const [output, summary] = [join(repo, "output"), join(repo, "summary")];
  const { status } = spawnSync(
    process.execPath,
    [
      `--import=data:text/javascript,${encodeURIComponent(registry)}`,
      join(repo, "scripts/release/check.ts"),
      `--tag=${tag}`,
    ],
    { env: { ...process.env, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary } },
  );
  const read = (file: string) => (existsSync(file) ? readFileSync(file, "utf8") : "");
  return { status, output: read(output), summary: read(summary) };
}

describe("check.ts", () => {
  it("lets a release through when everything agrees", () => {
    expect(check()).toMatchObject({ status: 0, output: "build=true\nstage=true\n" });
  });

  it("does nothing for a version that npm has", () => {
    expect(check(200)).toMatchObject({ status: 0, output: "build=false\nstage=false\n" });
  });

  it.each([404, 200])(
    "builds in a rehearsal but never stages, when npm answers %i",
    (npmStatus) => {
      expect(check(npmStatus, "")).toMatchObject({
        status: 0,
        output: "build=true\nstage=false\n",
      });
    },
  );

  it("refuses a commit that isn't on main, even beside a tag named origin/main", () => {
    commit();
    git("tag", "origin/main");
    const { status, output, summary } = check();
    expect(status).toBe(1);
    expect(output).toBe("");
    expect(summary).toContain("isn't on main");
  });

  it("refuses to leave a note out of the changelog", () => {
    write(".changeset/new-thing.md", '---\n"glowyx-ui": minor\n---\n\nAdd a thing.\n');
    const { status, summary } = check();
    expect(status).toBe(1);
    expect(summary).toContain("new-thing.md");
    expect(summary).not.toContain("README.md");
  });

  it("says on the run's page that npm didn't answer", () => {
    const { status, output, summary } = check(503);
    expect(status).toBe(1);
    expect(output).toBe("");
    expect(summary).toContain("npm didn't answer");
    expect(summary).toContain("Re-run failed jobs");
  }, 15_000);

  it("says on the run's page that git couldn't tell", () => {
    git("update-ref", "-d", "refs/remotes/origin/main");
    const { status, summary } = check();
    expect(status).toBe(1);
    expect(summary).toContain("git couldn't tell");
  });
});
