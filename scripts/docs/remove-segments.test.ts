import { globSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { removeSegments } from "./remove-segments.ts";

const repo = join(import.meta.dirname, "..", "..");

let out: string;

beforeEach(async () => {
  out = await mkdtemp(join(tmpdir(), "glowyx-segments-"));
});

afterEach(async () => {
  await rm(out, { recursive: true, force: true });
});

async function put(path: string, body: string): Promise<void> {
  await mkdir(join(out, path, ".."), { recursive: true });
  await writeFile(join(out, path), body);
}

const left = async () =>
  (await readdir(out, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();

describe("removeSegments", () => {
  it("removes the parts of every page, and leaves the page and its index.txt", async () => {
    await put("__next._tree.txt", "1234");
    await put("index.html", "home");
    await put("docs/a/index.html", "a");
    await put("docs/a/index.txt", "a");
    await put("docs/a/__next._tree.txt", "12");
    await put("docs/a/__next.docs.!KHBpZWNlcyk.a.__PAGE__.txt", "123");
    await put("_next/static/chunks/app.js", "script");

    expect(await removeSegments(out)).toEqual({ files: 3, bytes: 9 });
    expect(await left()).toEqual(["app.js", "index.html", "index.html", "index.txt"]);
  });

  it("removes the folders that a build on Windows makes of them", async () => {
    await put("docs/a/index.html", "a");
    await put("docs/a/__next.docs/a/__PAGE__.txt", "123");
    await put("docs/a/__next.docs/a.txt", "1");

    expect(await removeSegments(out)).toEqual({ files: 2, bytes: 4 });
    expect(await readdir(join(out, "docs/a"))).toEqual(["index.html"]);
  });

  it("finds nothing the second time", async () => {
    await put("docs/index.html", "docs");
    expect(await removeSegments(out)).toEqual({ files: 0, bytes: 0 });
  });
});

it("takes nothing that a template asks for: none has a link that fetches ahead", () => {
  const files = globSync("templates/*/{app,components,content,lib}/**/*.{ts,tsx}", { cwd: repo });
  expect(files.length).toBeGreaterThan(100);
  const ahead = files.filter((path) =>
    /from "next\/link"|\bprefetch\(/.test(readFileSync(join(repo, path), "utf8")),
  );
  expect(ahead).toEqual([]);
});
