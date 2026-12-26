import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterAll, expect, it } from "vitest";
import { fontProblems, googleFonts } from "./font.ts";
import type { RegistryItem } from "./lib.ts";

const out = mkdtempSync(join(tmpdir(), "glowyx-registry-"));

afterAll(() => rmSync(out, { recursive: true, force: true }));

const read = (name: string) => JSON.parse(readFileSync(join(out, "r", `${name}.json`), "utf8"));

it("lists each item's files in the index at the places the item serves them at", () => {
  const build = join(import.meta.dirname, "build.ts");
  execFileSync(process.execPath, [build, "--out", out], { stdio: "pipe" });
  const { items } = read("registry") as { items: RegistryItem[] };
  expect(items.length).toBeGreaterThan(0);
  for (const { name, files } of items) {
    const served = read(name) as RegistryItem;
    // The CLI reads the index by the same schema as an item, where a plain file must have a target. One
    // that lacks it, and the whole index is refused: no search, no list.
    const places = (all: RegistryItem["files"]) => all.map(({ path, target }) => [path, target]);
    expect([name, places(files)]).toEqual([name, places(served.files)]);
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

/** The names of shadcn's own files in components/ui, by shadcn 4.24.1. */
const shadcnNames = new Set(
  `accordion alert alert-dialog aspect-ratio attachment avatar badge breadcrumb bubble button
  button-group calendar card carousel chart checkbox collapsible combobox command context-menu
  dialog direction drawer dropdown-menu empty field form hover-card input input-group input-otp item
  kbd label marker menubar message message-scroller native-select navigation-menu pagination popover
  progress radio-group resizable scroll-area select separator sheet sidebar skeleton slider sonner
  spinner switch table tabs textarea toggle toggle-group tooltip`.split(/\s+/),
);

const items = () => {
  const listed = read("registry") as { items: RegistryItem[] };
  return listed.items.map(({ name }) => read(name) as RegistryItem);
};
const importsOf = ({ files }: RegistryItem) =>
  files.flatMap(({ content }) =>
    Array.from(content.matchAll(/from "@\/registry\/glowyx\/([^"]+)"/g), ([, file = ""]) => file),
  );

/** These use nothing of the other component but what shadcn's own has too, so either file will do. */
const withEither = [
  "command imports ui/kbd",
  "hover-card imports ui/button",
  "hover-card imports ui/skeleton",
  "input-group imports ui/button",
];

it("lets no component that shadcn has too import a file that a project may have of its own", () => {
  // shadcn asks before it replaces a file. Whoever keeps their own dialog.tsx must still be able
  // to add Drawer, so what components share is in a file whose name shadcn doesn't use. A block, or a
  // component that only we have, may be made of whole components, and then needs ours.
  const imported = items()
    .filter(({ name }) => shadcnNames.has(name))
    .flatMap((item) =>
      importsOf(item)
        .filter((file) => file.startsWith("ui/") && shadcnNames.has(file.slice(3)))
        .map((file) => `${item.name} imports ${file}`)
        .filter((line) => !withEither.includes(line)),
    );
  expect(imported).toEqual([]);
});

it("brings every file that an item's files import, with the item alone", () => {
  const byName = new Map(items().map((item) => [item.name, item]));
  const lacking = [...byName.values()].flatMap((item) => {
    const brought = new Set([item]);
    for (const { registryDependencies } of brought)
      for (const url of registryDependencies) {
        const needed = byName.get(basename(url, ".json"));
        if (needed) brought.add(needed);
      }
    const files = new Set(
      Array.from(brought).flatMap(({ files }) =>
        files.map(({ path }) => path.replace(/^registry\/glowyx\//, "").replace(/\.tsx?$/, "")),
      ),
    );
    return Array.from(brought)
      .flatMap(importsOf)
      .filter((file) => !files.has(file))
      .map((file) => `${item.name} doesn't bring ${file}`);
  });
  expect(lacking).toEqual([]);
});

it("gives every theme all the tokens of the default one, and the wireframe mode", () => {
  const all = items();
  const names = (tokens: object | undefined) => Object.keys(tokens ?? {}).sort();
  const theme = all.find(({ name }) => name === "theme");
  expect(names(theme?.cssVars?.light).length).toBeGreaterThan(30);
  for (const { name, type, cssVars, css } of all) {
    if (type !== "registry:theme") continue;
    expect([name, names(cssVars?.light)]).toEqual([name, names(theme?.cssVars?.light)]);
    expect([name, names(cssVars?.dark)]).toEqual([name, names(theme?.cssVars?.dark)]);
    expect([name, css]).toEqual([name, theme?.css]);
  }
});

it("tells a copied file of colours day from night, as tokens.css does for the package", () => {
  // The rules of the two switches alone: which elements, and what they are there.
  const switches = (css: string) =>
    Array.from(
      css.matchAll(/([^{}]*)\{[^{}]*--glowyx-if-light:([^;]*);\s*--glowyx-if-dark:([^;]*);/g),
      ([, on = "", light = "", dark = ""]) =>
        [on.replace(/\/\*[\s\S]*?\*\//g, ""), light, dark].map((part) =>
          part.replace(/\s+/g, " ").trim(),
        ),
    );
  const styles = join(import.meta.dirname, "../../packages/ui/src/styles");
  const wanted = switches(readFileSync(join(styles, "tokens.css"), "utf8"));
  expect(wanted.map(([, ...values]) => values)).toEqual([
    ["initial", ""],
    ["", "initial"],
  ]);
  const files = items().flatMap(({ files }) => files.filter(({ path }) => path.endsWith(".css")));
  const readers = files.filter(({ content }) => content.includes("var(--glowyx-if-"));
  expect(readers.map(({ path }) => basename(path))).toContain("preset-brand.css");
  for (const { path, content } of readers)
    expect([path, switches(content)]).toEqual([path, wanted]);
});

it("names fonts that Google Fonts has, in the form that the shadcn CLI writes", () => {
  const google = googleFonts();
  for (const { name, type, font } of items()) {
    if (type !== "registry:font") continue;
    expect([name, font && fontProblems(font, google)]).toEqual([name, []]);
  }
});
