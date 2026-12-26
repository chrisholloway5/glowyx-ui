import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { drawingIds } from "./drawing.ts";
import { beginningOf, beginnings, fileName, iconPaths } from "./files.ts";

describe("the files that icons share", () => {
  it("have a place for every id", () => {
    for (const letter of "abcdefghijklmnopqrstuvwxyz") expect(beginnings).toContain(letter);
    expect(new Set(beginnings).size).toBe(beginnings.length);
    for (const beginning of beginnings) expect(beginning).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it("are chosen by the longest beginning that fits", () => {
    expect(beginningOf("message")).toBe("message");
    expect(beginningOf("message-plus")).toBe("message");
    expect(beginningOf("mess")).toBe("me");
    expect(() => beginningOf("3d")).toThrow("3d: an id starts with a small letter");
  });

  // An import from a file loads all of it before a build drops what isn't used.
  it("stay small: add a longer beginning to files.json when one has more than 150 drawings", () => {
    const count = new Map<string, number>();
    for (const id of drawingIds()) {
      const beginning = beginningOf(id);
      count.set(beginning, (count.get(beginning) ?? 0) + 1);
    }
    expect([...count].filter(([, drawings]) => drawings > 150)).toEqual([]);
  });
});

describe("their paths in package.json", () => {
  const ids = [...drawingIds(), "container-ship", "message-plus-two", "zzz"];
  let folder = "";
  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), "glowyx-paths-"));
    const root = join(folder, "node_modules", "set");
    const icons = join(root, "dist", "icons");
    mkdirSync(icons, { recursive: true });
    writeFileSync(join(root, "package.json"), JSON.stringify({ exports: iconPaths(ids) }));
    // Each exports the one name `only`, whose type says which file it is.
    for (const beginning of beginnings) {
      const file = join(icons, fileName(beginning));
      writeFileSync(`${file}.js`, "export const only = 0;");
      writeFileSync(`${file}.d.ts`, `export declare const only: "${beginning}";`);
    }
  });
  afterAll(() => rmSync(folder, { recursive: true }));

  it("lead from every id to its file in Node.js", () => {
    const { resolve } = createRequire(join(folder, "app.js"));
    // Such an id is a beginning itself.
    expect(beginnings).toContain("bag");
    expect(ids).toContain("bag");
    for (const id of ids) {
      const file = `${fileName(beginningOf(id))}.js`;
      expect(resolve(`set/icons/${id}`)).toBe(
        join(folder, "node_modules", "set", "dist", "icons", file),
      );
    }
  });

  it("and in TypeScript", { timeout: 60_000 }, () => {
    const lines = ids.map(
      (id, at) =>
        `import { only as a${at} } from "set/icons/${id}"; a${at} satisfies "${beginningOf(id)}";`,
    );
    writeFileSync(join(folder, "app.ts"), lines.join("\n"));
    const tsc = join(import.meta.dirname, "../../node_modules/typescript/lib/tsc.js");
    const options = ["--noEmit", "--module", "esnext", "--moduleResolution", "bundler"];
    const run = spawnSync(process.execPath, [tsc, ...options, "app.ts"], {
      cwd: folder,
      encoding: "utf8",
    });
    expect(run.stdout).toBe("");
    expect(run.status).toBe(0);
  });
});
