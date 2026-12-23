import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, it } from "vitest";
import type { RegistryItem } from "./lib.ts";

const out = mkdtempSync(join(tmpdir(), "glowyx-registry-"));

afterAll(() => rmSync(out, { recursive: true, force: true }));

const read = (name: string) => JSON.parse(readFileSync(join(out, "r", `${name}.json`), "utf8"));

it("lists each item's files in the index at the paths the item serves them at", () => {
  const build = join(import.meta.dirname, "build.ts");
  execFileSync(process.execPath, [build, "--out", out], { stdio: "pipe" });
  const { items } = read("registry") as { items: RegistryItem[] };
  expect(items.length).toBeGreaterThan(0);
  for (const { name, files } of items) {
    const served = read(name) as RegistryItem;
    expect(files.map((file) => file.path)).toEqual(served.files.map((file) => file.path));
  }
});
