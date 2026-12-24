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

it("brings Menu with Context Menu, whose items are Menu's parts, though it imports nothing of it", () => {
  const { items } = read("registry") as { items: RegistryItem[] };
  const menu = expect.stringMatching(/^http.*\/r\/menu\.json$/);
  const listed = items.find(({ name }) => name === "context-menu");
  for (const item of [read("context-menu") as RegistryItem, listed]) {
    expect(item?.registryDependencies).toContainEqual(menu);
  }
});

it("lets no component import another component's file, which a project may have of its own", () => {
  const { items } = read("registry") as { items: RegistryItem[] };
  // shadcn asks before it replaces a file. Whoever keeps their own dialog.tsx must still be able
  // to add Drawer, so what components share comes from lib/ or hooks/, or from a file whose name
  // shadcn doesn't use. A block is made of whole components, so it has to import them.
  const ours = new Set(["chart-parts"]);
  const components = items.filter(({ type }) => type !== "registry:block");
  const imported = components.flatMap(({ name }) =>
    (read(name) as RegistryItem).files.flatMap(({ content }) =>
      Array.from(
        content.matchAll(/from "@\/registry\/glowyx\/ui\/([\w-]+)"/g),
        ([, file = ""]) => file,
      )
        .filter((file) => file !== name && !ours.has(file))
        .map((file) => `${name} imports ${file}`),
    ),
  );
  expect(imported).toEqual([]);
});
