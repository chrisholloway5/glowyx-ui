import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flattenSegmentDirs } from "./flatten-segments.ts";

let out: string;

beforeEach(async () => {
  out = await mkdtemp(join(tmpdir(), "glowyx-segments-"));
});

afterEach(async () => {
  await rm(out, { recursive: true, force: true });
});

async function put(path: string, body = path): Promise<void> {
  await mkdir(join(out, path, ".."), { recursive: true });
  await writeFile(join(out, path), body);
}

describe("flattenSegmentDirs", () => {
  it("turns a nested segment folder into the dotted file name the router fetches", async () => {
    await put("docs/getting-started/__next.docs/getting-started/__PAGE__.txt", "page");

    const moved = await flattenSegmentDirs(out);

    expect(moved).toBe(1);
    expect(await readdir(join(out, "docs/getting-started"))).toEqual([
      "__next.docs.getting-started.__PAGE__.txt",
    ]);
    expect(
      await readFile(
        join(out, "docs/getting-started/__next.docs.getting-started.__PAGE__.txt"),
        "utf8",
      ),
    ).toBe("page");
  });

  it("leaves files that are already flat, and other folders, alone", async () => {
    await put("__next.__PAGE__.txt");
    await put("__next._tree.txt");
    await put("docs/getting-started/index.html");
    await put("_next/static/chunks/app.js");

    expect(await flattenSegmentDirs(out)).toBe(0);
    expect((await readdir(out)).sort()).toEqual([
      "__next.__PAGE__.txt",
      "__next._tree.txt",
      "_next",
      "docs",
    ]);
    expect(await readdir(join(out, "_next/static/chunks"))).toEqual(["app.js"]);
  });

  it("flattens every segment folder in the tree", async () => {
    await put("_not-found/__next._not-found/__PAGE__.txt");
    await put("docs/a/__next.docs/a/__PAGE__.txt");
    await put("docs/a/__next.docs/a.txt");

    expect(await flattenSegmentDirs(out)).toBe(3);
    expect(await readdir(join(out, "_not-found"))).toEqual(["__next._not-found.__PAGE__.txt"]);
    expect((await readdir(join(out, "docs/a"))).sort()).toEqual([
      "__next.docs.a.__PAGE__.txt",
      "__next.docs.a.txt",
    ]);
  });
});
