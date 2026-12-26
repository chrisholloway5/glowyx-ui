import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { unzip } from "../docs/unzip.ts";
import { loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { filesOf, zipOf } from "./archive.ts";
import { BASE, filesIn, folderOf, templatesIn } from "./files.ts";

const templates = templatesIn(await loadLibrary());

describe("the archive of a template", () => {
  it.each(templates.map(({ id }) => id))("%s is one folder with every file, as it is", (id) => {
    const files = unzip(zipOf(id, filesOf(id)));
    const own = filesIn(repo, folderOf(id));
    expect([...files.keys()]).toEqual(own.map((path) => path.replace(/^templates\//, "")));
    for (const path of own) {
      const packed = files.get(path.replace(/^templates\//, ""));
      expect(packed?.equals(readFileSync(join(repo, path))), path).toBe(true);
    }
    // What a project needs to begin, and what npm and Git look for.
    for (const name of ["package.json", ".gitignore", "README.md", "LICENSE", "tsconfig.json"])
      expect(files.has(`${id}/${name}`), name).toBe(true);
  });

  it("never holds what a build has left in the folder", () => {
    for (const { id } of templates)
      for (const path of filesOf(id).keys())
        expect(path).not.toMatch(/^(?:node_modules|out|\.next)\//);
  });

  it("isn't made from a commit that hasn't got the template", () => {
    expect(() => filesOf("no-such-template", "HEAD")).toThrow("no-such-template");
  });
});

it("a template comes with the licence of the library", () => {
  const licence = readFileSync(join(repo, "LICENSE"), "utf8");
  expect(existsSync(join(repo, BASE, "LICENSE"))).toBe(true);
  expect(readFileSync(join(repo, BASE, "LICENSE"), "utf8")).toBe(licence);
});
