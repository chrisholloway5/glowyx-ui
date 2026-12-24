// @vitest-environment jsdom
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { parseBarrel } from "../../../../scripts/registry/lib";
import type { DrawnItem, HookItem } from "../content/item";
import { isDrawn } from "../content/kinds";
import { usageSnippet } from "../content/snippets";
import { items } from "../lists/items";
import { copiedCode } from "./code-files";
import { codeHref } from "./code-page";
import { copiedFiles } from "./copied-files";
import { InstallTabs, REGISTRY_URL } from "./install-tabs";
import { type RegistryItem, readItem } from "./registry-item";

const docsRoot = join(import.meta.dirname, "..", "..");
const repo = join(docsRoot, "..", "..");
const out = mkdtempSync(join(tmpdir(), "glowyx-install-"));

// The registry this source builds, not the one a docs build may have left in public/r.
vi.mock("./registry-item", () => ({
  hasItem: (name: string) => existsSync(join(out, "r", `${name}.json`)),
  readItem: (name: string) => JSON.parse(readFileSync(join(out, "r", `${name}.json`), "utf8")),
}));
// Highlighting splits the code into spans.
vi.mock("./code-block", () => ({
  CodeBlock: ({ code }: { code: string }) => <pre>{code}</pre>,
}));
// The page of a file's code comes from a build. What it holds, and where, is all that counts here.
vi.mock("./code-file", () => ({
  CodeFile: ({ path, title }: { path: string; title: string }) => (
    <a href={codeHref(path)}>{title}</a>
  ),
}));

/** The registry item that has each name glowyx-ui exports. */
let itemOf: (name: string) => string;

beforeAll(() => {
  execFileSync(process.execPath, [join(repo, "scripts/registry/build.ts"), "--out", out]);
  const { items } = JSON.parse(readFileSync(join(repo, "registry.json"), "utf8"));
  const barrel = parseBarrel(readFileSync(join(repo, "packages/ui/src/index.ts"), "utf8"), items);
  itemOf = (name) => barrel.get(name)?.item ?? `no item exports ${name}`;
  for (const { name } of items) for (const file of copiedFiles(readItem(name))) fileAt.set(...file);
  vi.spyOn(process, "cwd").mockReturnValue(docsRoot); // where the docs are built from
});

afterAll(() => {
  vi.restoreAllMocks();
  rmSync(out, { recursive: true, force: true });
});

/** "@base-ui/react/menu" and "@base-ui/react@^1.10.0" → "@base-ui/react" */
const packageOf = (specifier: string) => /^(?:@[^/]+\/)?[^/@]+/.exec(specifier)?.[0] ?? specifier;

/** What some code imports: our components' items, other npm packages, and files of the project. */
function importsOf(sources: string[]) {
  const items = new Set<string>();
  const packages = new Set<string>();
  const files = new Set<string>();
  const statements = sources
    .join("\n")
    .matchAll(/^(?:import|export)\b([^"';]*)\bfrom "([^"]+)";/gm);
  for (const [, names = "", from = ""] of statements) {
    if (from === "glowyx-ui")
      for (const [name] of names.matchAll(/[A-Za-z]\w*(?=\s*[,}]| as )/g)) items.add(itemOf(name));
    else if (from.startsWith("@/")) files.add(from.slice(2));
    else if (from !== "react" && from !== "react-dom" && !from.startsWith("."))
      packages.add(packageOf(from));
  }
  return { items: [...items], packages: [...packages], files: [...files] };
}

/** An item with everything the CLI adds along with it, each once: two may need each other. */
function withDependencies(name: string, seen = new Set<string>()): RegistryItem[] {
  if (seen.has(name)) return [];
  seen.add(name);
  const item = readItem(name);
  const others = (item.registryDependencies ?? []).map(
    (url) => /([\w-]+)\.json$/.exec(url)?.[1] ?? url,
  );
  return [item, ...others.flatMap((other) => withDependencies(other, seen))];
}

/** Every file of the registry as the CLI writes it, by its path. */
const fileAt = new Map<string, string>();

/** What the page shows for one way to install its component. */
function readTab(item: DrawnItem | HookItem, title: "Package" | "CLI" | "Manual") {
  const page = new DOMParser().parseFromString(
    renderToStaticMarkup(<InstallTabs item={item} />),
    "text/html",
  );
  const titles = [...page.querySelectorAll("[role=tab]")].map((tab) => tab.textContent);
  const panel = page.querySelectorAll("[role=tabpanel]")[titles.indexOf(title)] as Element;
  const files = [...panel.querySelectorAll("a")].flatMap((link) => {
    const title = link.textContent;
    const code = fileAt.get(title);
    return code && link.getAttribute("href") === codeHref(copiedCode(title)) ? { title, code } : [];
  });
  const commands = [...panel.querySelectorAll("pre")].flatMap((pre) => pre.textContent.split("\n"));
  const argumentsOf = (command: string) =>
    commands
      .filter((line) => line.startsWith(command))
      .flatMap((line) => line.slice(command.length).trim().split(/\s+/));
  return {
    files,
    installed: argumentsOf("npm install"),
    sources: argumentsOf("@source"),
    added: argumentsOf("npx shadcn@latest add"),
    linked: [...panel.querySelectorAll("a")].flatMap(
      (link) => /\/docs\/(?:components|hooks)\/([\w-]+)\/?$/.exec(link.href)?.[1] ?? [],
    ),
  };
}

const installed = items.flatMap((item) => (isDrawn(item) || item.kind === "hook" ? [item] : []));

describe.each(installed.map((item) => [item.id, item] as const))("%s", (_, item) => {
  /** What the page's own code imports: its usage, and its examples. */
  const needed = () =>
    importsOf([
      usageSnippet(item),
      ...item.examples.map((key) =>
        readFileSync(join(docsRoot, "src", "examples", `${key}.tsx`), "utf8"),
      ),
    ]);

  it("installs what its page imports with the package", () => {
    expect(readTab(item, "Package").installed).toEqual(
      expect.arrayContaining(["glowyx-ui", ...needed().packages]),
    );
  });

  it("names its own file in the line for a stylesheet without the rest", () => {
    const { sources } = readTab(item, "Package");
    if (item.kind === "hook") expect(sources).toEqual([]);
    else expect(sources.join()).toMatch(new RegExp(`[/{]components/\\w+/${item.id}[,.]`));
  });

  // Without them, the trigger of Tooltip's own example would be a button without styles.
  it("gives the lines of the other components that its page's code draws", () => {
    if (item.kind === "hook") return;
    const { sources, linked } = readTab(item, "Package");
    const drawn = needed().items.filter((id) => items.some((one) => one.id === id && isDrawn(one)));
    const missing = drawn.filter((id) => !new RegExp(`/${id}[,.}]`).test(sources.join()));
    expect(missing).toEqual([]);
    const brought = withDependencies(item.id).map(({ name }) => name);
    expect([...brought, ...linked]).toEqual(expect.arrayContaining(drawn));
  });

  it("adds what its page imports with the CLI", () => {
    const { added, installed } = readTab(item, "CLI");
    const slugs = added.map((url) => {
      expect(url.startsWith(`${REGISTRY_URL}/`), url).toBe(true);
      return url.slice(REGISTRY_URL.length + 1).replace(/\.json$/, "");
    });
    expect(slugs[0]).toBe(item.id);
    const items = slugs.flatMap((name) => withDependencies(name));
    expect(items.map((item) => item.name)).toEqual(expect.arrayContaining(needed().items));
    const packages = items.flatMap((item) => item.dependencies ?? []).map(packageOf);
    expect([...packages, ...installed]).toEqual(expect.arrayContaining(needed().packages));
  });

  it("shows every file to copy by hand, as the CLI writes it, and names their packages", () => {
    const { files, installed, linked } = readTab(item, "Manual");
    const imported = importsOf(files.map((file) => file.code));
    const own = item.kind === "hook" ? `hooks/${item.id}.ts` : `components/ui/${item.id}.tsx`;
    expect(files.map((file) => file.title)).toContain(own);
    expect(files.map((file) => file.title.replace(/\.tsx?$/, ""))).toEqual(
      expect.arrayContaining(imported.files),
    );
    const unmapped = files.filter(({ code }) => code.includes("@/registry/"));
    expect(unmapped.map(({ title }) => title)).toEqual([]);
    // A piece may need nothing but React, and then there is no command to install nothing.
    expect(installed).not.toContain("");
    expect(installed).toEqual(expect.arrayContaining([...imported.packages, ...needed().packages]));
    const copied = files.map(({ title }) => title.replace(/^.*\/|\.tsx?$/g, ""));
    const elsewhere = linked.flatMap((name) => withDependencies(name)).map((item) => item.name);
    expect([...copied, ...elsewhere]).toEqual(expect.arrayContaining(needed().items));
  });
});
