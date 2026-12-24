import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { textOf, unpack } from "../../../apps/docs/src/site/code/runs.ts";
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

const read = (path: string) => textOf(unpack(JSON.parse(files.get(path) ?? "[]")));

it("has the examples and a template's files as they stand, and nobody's tests", async () => {
  const library = await loadLibrary();
  for (const path of [
    "apps/docs/src/examples/select-basic.tsx",
    "apps/docs/src/blocks/analytics-dashboard/analytics-dashboard-data.ts",
  ]) {
    expect(read(`code/ours/${path}.json`)).toBe(library.read(path).trimEnd());
  }
  expect([...files.keys()].filter((path) => path.includes(".test."))).toEqual([]);
});

it("leaves out of an example what is for our linter", async () => {
  const path = "apps/docs/src/examples/back-to-top-basic.tsx";
  expect((await loadLibrary()).read(path)).toContain("biome-ignore");
  const code = read(`code/ours/${path}.json`);
  expect(code).toContain("<BackToTop");
  expect(code).not.toContain("biome-ignore");
});

it("has the copied files of a piece and of all it needs, with an app's own paths", () => {
  expect(read("code/copied/components/ui/select.tsx.json")).toContain('from "@/lib/popup-styles"');
  expect(files.has("code/copied/lib/popup-styles.ts.json")).toBe(true);
  expect(read("code/copied/components/analytics-dashboard/analytics-dashboard.tsx.json")).toContain(
    'from "@/components/ui/card"',
  );
  const texts = [...files.keys()].filter((path) => path.startsWith("code/copied/")).map(read);
  expect(texts.filter((text) => text.includes("@/registry/"))).toEqual([]);
});

it("says what a piece's own file weighs", () => {
  const sizes = JSON.parse(files.get("code/sizes.json") ?? "{}");
  expect(Object.keys(sizes).sort()).toEqual(["back-to-top", "select"]);
  expect(sizes.select).toBeGreaterThan(500);
  expect(sizes.select).toBeLessThan(10_000);
});
