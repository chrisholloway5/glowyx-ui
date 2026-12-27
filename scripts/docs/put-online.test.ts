import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { replaceAll, waitFor } from "./put-online.ts";

describe("replaceAll", () => {
  let folder: string;
  const git = (where: string, ...args: string[]) =>
    execFileSync("git", ["-C", join(folder, where), ...args], { encoding: "utf8" }).trim();
  const put = async (path: string, body: string) => {
    await mkdir(join(folder, path, ".."), { recursive: true });
    await writeFile(join(folder, path), body);
  };
  /** Another run on another machine: it clones anew, no deeper than the last commit. */
  const deploy = async () => {
    await rm(join(folder, "clone"), { recursive: true, force: true });
    const from = `file:///${join(folder, "hub").replaceAll("\\", "/").replace(/^\//, "")}`;
    execFileSync("git", ["clone", "--quiet", "--depth", "1", from, join(folder, "clone")], {
      stdio: "ignore",
    });
    return replaceAll(join(folder, "built"), join(folder, "clone"), "Built files");
  };

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "glowyx-online-"));
    await mkdir(join(folder, "hub"));
    git("hub", "init", "--quiet", "--bare", "--initial-branch=main");
    // As a new repository on GitHub, with nothing but its README.
    await put("first/README.md", "# New\n");
    git("first", "init", "--quiet", "--initial-branch=main");
    git("first", "-c", "core.safecrlf=false", "add", ".");
    git("first", "-c", "user.name=a", "-c", "user.email=a@b.c", "commit", "--quiet", "-m", "First");
    git("first", "push", "--quiet", join(folder, "hub"), "main");
    await put("built/_next/a.js", "one\r\n");
    await put("built/.nojekyll", "");
    await put("built/.gitignore", "*.js\n");
    await put("built/index.html", "<title>Home</title>\n");
    await put("built/made.txt", "1\n");
  });
  afterEach(() => rm(folder, { recursive: true, force: true }));

  it("puts all files there as they are, those with a dot too, and takes away what was there", async () => {
    expect(await deploy()).toBe(true);
    expect(git("hub", "ls-tree", "-r", "--name-only", "main").split("\n")).toEqual([
      ".gitignore",
      ".nojekyll",
      "_next/a.js",
      "index.html",
      "made.txt",
    ]);
    expect(git("hub", "cat-file", "-s", "main:_next/a.js")).toBe("5");
    expect(git("hub", "log", "-1", "--format=%an <%ae>", "main")).toBe(
      "chrisholloway5 <43516439+chrisholloway5@users.noreply.github.com>",
    );
    // The folder itself stays a folder of files.
    expect(existsSync(join(folder, "built", ".git"))).toBe(false);
  });

  // Without its variable, the checkout before it would be of our own repository.
  it("leaves a repository alone that has something else in it", async () => {
    await put("first/package.json", "{}");
    git("first", "add", "package.json");
    git("first", "-c", "user.name=a", "-c", "user.email=a@b.c", "commit", "--quiet", "-m", "More");
    git("first", "push", "--quiet", join(folder, "hub"), "main");
    const before = git("hub", "rev-parse", "main");
    await expect(deploy()).rejects.toThrow("it has package.json. Nothing was pushed");
    expect(git("hub", "rev-parse", "main")).toBe(before);
  });

  it("keeps one commit, whatever comes after, and none for the same files", async () => {
    await deploy();
    const first = git("hub", "rev-parse", "main");
    expect(await deploy()).toBe(false);
    expect(git("hub", "rev-parse", "main")).toBe(first);
    await put("built/index.html", "<title>Other</title>\n");
    expect(await deploy()).toBe(true);
    expect(git("hub", "rev-list", "--count", "main")).toBe("1");
    expect(git("hub", "show", "main:index.html")).toBe("<title>Other</title>");
  });
});

describe("waitFor", () => {
  const url = "https://live.example.com";
  const open = { "access-control-allow-origin": "*" };
  const look = (answer: (time: number) => Response, wait = vi.fn(async () => {})) => {
    let times = 0;
    const ask = async () => answer(times++);
    return { wait, problem: waitFor(url, "new\n", { fetch: ask, wait, minutes: 1 }) };
  };

  it("waits until the new files are there", async () => {
    const { wait, problem } = look((time) =>
      time === 0
        ? new Response("", { status: 404 })
        : new Response(time < 3 ? "old\n" : "new\n", { headers: open }),
    );
    expect(await problem).toBeUndefined();
    expect(wait).toHaveBeenCalledTimes(3);
  });

  it("says what is wrong when they don't come", async () => {
    expect(await look(() => new Response("old\n", { headers: open })).problem).toBe(
      `${url} still has the old files after 1 minutes`,
    );
    expect(await look(() => new Response("", { status: 404 })).problem).toBe(
      `${url} answers 404 after 1 minutes`,
    );
    expect(
      await look(() => {
        throw new Error("no such host");
      }).problem,
    ).toBe(`${url} can't be reached: no such host after 1 minutes`);
  });

  it("refuses an address whose fonts a page of ours couldn't use", async () => {
    const { wait, problem } = look(() => new Response("new\n"));
    expect(await problem).toBe(`${url} doesn't let pages of another address read its files`);
    expect(wait).not.toHaveBeenCalled();
  });
});
