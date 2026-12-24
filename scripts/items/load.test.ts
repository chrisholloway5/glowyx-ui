import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ENTRIES, loadItems, repo, sourceOf } from "./load.ts";

const folderWith = (files: Record<string, string>) => {
  const folder = mkdtempSync(join(tmpdir(), "glowyx-items-"));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  return folder;
};
const lib = (id: string, title: string) =>
  `export default { kind: "lib", id: "${id}", title: "${title}", description: "X." };`;

describe("loadItems", () => {
  it("reads every entry", async () => {
    const files = readdirSync(join(repo, ENTRIES)).map((name) => name.replace(/\.ts$/, ""));
    const items = await loadItems();
    expect(items.map(({ id }) => id).sort()).toEqual(files.sort());
    for (const item of items) {
      const source = sourceOf(item);
      if (source) expect(existsSync(join(repo, source)), source).toBe(true);
    }
  });

  // The other scripts run in Node, which takes no import without an ending and no TypeScript of its own.
  it("reads them in plain Node", () => {
    const run = spawnSync(
      process.execPath,
      [
        "-e",
        'import("./scripts/items/load.ts").then((m) => m.loadItems()).then((i) => console.log(i.length > 0))',
      ],
      { cwd: repo, encoding: "utf8" },
    );
    expect(run.stderr.replace(/^.*ExperimentalWarning[\s\S]*$/m, "")).toBe("");
    expect(run.stdout.trim()).toBe("true");
  });

  it("puts them in order", async () => {
    const folder = folderWith({ "a.ts": lib("a", "Zebra"), "b.ts": lib("b", "Ant") });
    expect((await loadItems(folder)).map(({ id }) => id)).toEqual(["b", "a"]);
  });

  it("says which files are no entries", async () => {
    const folder = folderWith({
      "a.ts": lib("b", "B"),
      "c.ts": "export const c = 1;",
      "e.ts": 'export default { kind: "lib", id: "e", title: "E" };',
      "f.ts":
        'export default { kind: "hook", id: "f", title: "F", description: "X.", category: "hoks" };',
      "d.ts": 'throw new Error("no luck\\nat all");',
    });
    await expect(loadItems(folder)).rejects.toThrow(
      [
        `${ENTRIES}/a.ts: its id is "b", which isn't its name`,
        `${ENTRIES}/c.ts: has no entry as its default export`,
        `${ENTRIES}/d.ts: no luck`,
        `${ENTRIES}/e.ts: has no title or no description`,
        `${ENTRIES}/f.ts: its category is "hoks", and there is none by that name`,
      ].join("\n"),
    );
  });
});

describe("sourceOf", () => {
  it("names the file of a piece, for each kind that has one", () => {
    expect(sourceOf({ kind: "icon", id: "bell" })).toBe(
      "packages/ui/src/components/icons/bell.tsx",
    );
    expect(sourceOf({ kind: "hook", id: "use-in-view" })).toBe(
      "packages/ui/src/hooks/use-in-view.ts",
    );
    expect(sourceOf({ kind: "block", id: "pricing" })).toBe(
      "apps/docs/src/blocks/pricing/pricing.tsx",
    );
    expect(sourceOf({ kind: "theme", id: "ocean" })).toBe("packages/ui/src/themes/ocean.css");
    expect(sourceOf({ kind: "theme", id: "theme" })).toBe("packages/ui/src/styles/tokens.css");
    expect(sourceOf({ kind: "font", id: "inter" })).toBeUndefined();
    expect(sourceOf({ kind: "lib", id: "glow" })).toBeUndefined();
  });
});
