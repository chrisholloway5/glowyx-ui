import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  type RegistryItem,
  targetPath,
  withDefaultAliases,
} from "../../../apps/docs/src/content/copied-file.ts";
import { isWhole, textOf, unpack } from "../../../apps/docs/src/site/code/runs.ts";
import { loadLibrary } from "../../items/library.ts";
import { repo } from "../../items/load.ts";
import { codeOf } from "./code.ts";

const out = mkdtempSync(join(tmpdir(), "glowyx-code-"));
let files: ReadonlyMap<string, string>;

beforeAll(async () => {
  execFileSync(process.execPath, [join(repo, "scripts/registry/build.ts"), "--out", out]);
  const { items } = await loadLibrary();
  files = await codeOf(items, new Set(["select", "back-to-top", "analytics-dashboard"]), {
    registry: join(out, "r"),
    cache: join(out, "cache"),
  });
  // The registry of the whole library comes first, which takes a busy computer more than a minute.
}, 180_000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

/** Our own files on the page of a piece, by their names. */
const ours = (id: string) => JSON.parse(files.get(`code/ours/${id}.json`) ?? "{}");
const read = (id: string, name: string) => textOf(unpack(ours(id)[name]));

it("has all examples of a piece in one file, as they stand, and so a section's, without its tests", async () => {
  const library = await loadLibrary();
  const select = library.items.find(({ id }) => id === "select");
  const keys = select && "examples" in select ? select.examples : [];
  expect(keys.length).toBeGreaterThan(1);
  expect(Object.keys(ours("select"))).toEqual(keys.map((key) => `${key}.tsx`));
  expect(read("select", "select-basic.tsx")).toBe(
    library.read("apps/docs/src/examples/select-basic.tsx").trimEnd(),
  );
  const data = "analytics-dashboard-data.ts";
  expect(read("analytics-dashboard", data)).toBe(
    library.read(`apps/docs/src/blocks/analytics-dashboard/${data}`).trimEnd(),
  );
  const names = Object.keys(ours("analytics-dashboard"));
  expect(names.filter((name) => name.includes(".test."))).toEqual([]);
});

it("leaves out of an example what is for our linter", async () => {
  const path = "apps/docs/src/examples/back-to-top-basic.tsx";
  expect((await loadLibrary()).read(path)).toContain("biome-ignore");
  const code = read("back-to-top", "back-to-top-basic.tsx");
  expect(code).toContain("<BackToTop");
  expect(code).not.toContain("biome-ignore");
});

it("has the colours of a piece's copied files and of all it needs, which fit the registry's text", () => {
  const items = [...files.keys()].flatMap(
    (path) => /^code\/copied\/(.+)\.json$/.exec(path)?.[1] ?? [],
  );
  expect(items).toEqual(expect.arrayContaining(["select", "popup-styles", "analytics-dashboard"]));
  for (const id of items) {
    const item: RegistryItem = JSON.parse(readFileSync(join(out, "r", `${id}.json`), "utf8"));
    const inks: Record<string, string> = JSON.parse(files.get(`code/copied/${id}.json`) ?? "{}");
    expect(Object.keys(inks)).toEqual(item.files.map(({ path }) => targetPath(path)));
    for (const { path, content } of item.files) {
      const text = withDefaultAliases(content).trimEnd();
      expect(text).not.toContain("@/registry/");
      expect(isWhole([inks[targetPath(path)] ?? "", text])).toBe(true);
      // Keywords are where they stand in the text: the colours are not those of another one as long.
      const runs = unpack([inks[targetPath(path)] ?? "", text]);
      const keywords = runs.flatMap(([ink, word]) => (ink === "k" ? word : [])).join("|");
      if (/\.tsx?$/.test(path)) expect(keywords).toMatch(/\bexport\b/);
    }
  }
});

it("says what a piece's own file weighs", () => {
  const sizes = JSON.parse(files.get("code/sizes.json") ?? "{}");
  expect(Object.keys(sizes).sort()).toEqual(["back-to-top", "select"]);
  expect(sizes.select).toBeGreaterThan(500);
  expect(sizes.select).toBeLessThan(10_000);
});
