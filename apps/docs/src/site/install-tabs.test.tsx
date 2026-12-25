// @vitest-environment jsdom
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { parseBarrel } from "../../../../scripts/registry/lib";
import { targetPath, withDefaultAliases } from "../content/copied-file.ts";
import type { DrawnItem, HookItem } from "../content/item";
import { isDrawn } from "../content/kinds";
import { REGISTRY_URL } from "../content/site.ts";
import { usageSnippet } from "../content/snippets";
import { items } from "../lists/items";
import { InstallTabs } from "./install-tabs";
import { type RegistryItem, readItem } from "./registry-item";

const docsRoot = join(import.meta.dirname, "..", "..");
const repo = join(docsRoot, "..", "..");
const out = mkdtempSync(join(tmpdir(), "glowyx-install-"));

// The registry this source builds, not the one a docs build may have left in public/r.
vi.mock("./registry-item", () => {
  const read = new Map<string, RegistryItem>();
  return {
    hasItem: (name: string) => existsSync(join(out, "r", `${name}.json`)),
    readItem: (name: string) => {
      const item =
        read.get(name) ?? JSON.parse(readFileSync(join(out, "r", `${name}.json`), "utf8"));
      read.set(name, item);
      return item;
    },
  };
});
// Highlighting splits the code into spans, and a static render doesn't wait for it.
vi.mock("./code-block", () => ({
  CodeBlock: ({ code }: { code: string }) => <pre>{code}</pre>,
}));
vi.mock("./command", () => ({
  Command: ({ command, what }: { command: string; what: string }) => (
    <pre title={what}>{command}</pre>
  ),
}));

// What the parts of an open tab ask for, which jsdom doesn't have.
for (const name of ["IntersectionObserver", "ResizeObserver"])
  vi.stubGlobal(
    name,
    class {
      observe() {}
      disconnect() {}
    },
  );

/** The registry item that has each name glowyx-ui exports. */
let itemOf: (name: string) => string;
/** The ids of the registry's items that bring files. */
let copyable: string[];

beforeAll(() => {
  execFileSync(process.execPath, [join(repo, "scripts/registry/build.ts"), "--out", out]);
  const { items } = JSON.parse(readFileSync(join(repo, "registry.json"), "utf8"));
  copyable = (items as RegistryItem[])
    .filter(({ files }) => files.length > 0)
    .map(({ name }) => name);
  const barrel = parseBarrel(readFileSync(join(repo, "packages/ui/src/index.ts"), "utf8"), items);
  itemOf = (name) => barrel.get(name)?.item ?? `no item exports ${name}`;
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

/** The files that the registry gives an app, by path, as the CLI writes them. */
const written = (names: string[]) =>
  new Map(
    names
      .flatMap((name) => readItem(name).files)
      .map(({ path, content }) => [targetPath(path), withDefaultAliases(content)]),
  );

let last: { of: string; page: Document } | undefined;

/** The three tabs of a piece. Its tests come one after another, so they are drawn once. */
function pageOf(item: DrawnItem | HookItem): Document {
  const of = `${item.id} ${process.env.NPM_EXPORTS}`;
  if (last?.of !== of) {
    const html = renderToStaticMarkup(<InstallTabs item={item} />);
    last = { of, page: new DOMParser().parseFromString(html, "text/html") };
  }
  return last.page;
}

/** What the page shows for one way to install its component. */
function readTab(item: DrawnItem | HookItem, title: "Package" | "CLI" | "Manual") {
  const page = pageOf(item);
  const titles = [...page.querySelectorAll("[role=tab]")].map((tab) => tab.textContent);
  const panel = page.querySelectorAll("[role=tabpanel]")[titles.indexOf(title)] as Element;
  const blocks = [...panel.querySelectorAll("pre")].map((pre) => pre.textContent ?? "");
  // In a tab that nobody has opened, and without script, a file is a link to its source.
  const files = [...panel.querySelectorAll<HTMLAnchorElement>(".file-links a")].map((link) => ({
    title: link.textContent.replace(/ on GitHub$/, ""),
    source: link.href,
  }));
  const commands = blocks.flatMap((code) => code.split("\n"));
  const argumentsOf = (command: string) =>
    commands
      .filter((line) => line.startsWith(command))
      .flatMap((line) => line.slice(command.length).trim().split(/\s+/));
  return {
    text: panel.textContent ?? "",
    blocks,
    commands,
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
    // The theme is for whoever wants our colours, and comes last.
    expect(added.at(-1)).toBe(`${REGISTRY_URL}/theme.json`);
    const slugs = added.slice(0, -1).map((url) => {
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
    const all = written(copyable);
    const codes = files.map(({ title }) => all.get(title) ?? `${title} isn't in the registry`);
    const imported = importsOf(codes);
    const own = item.kind === "hook" ? `hooks/${item.id}.ts` : `components/ui/${item.id}.tsx`;
    expect(files[0]?.title).toBe(own);
    for (const { source } of files) {
      const path = source.replace(/^.*\/blob\/main\//, "");
      expect(existsSync(join(repo, path)), source).toBe(true);
    }
    expect(files.map((file) => file.title.replace(/\.tsx?$/, ""))).toEqual(
      expect.arrayContaining(imported.files),
    );
    expect(codes.filter((code) => /@\/registry\/|isn't in the registry/.test(code))).toEqual([]);
    // A piece may need nothing but React, and then there is no command to install nothing.
    expect(installed).not.toContain("");
    expect(installed).toEqual(expect.arrayContaining([...imported.packages, ...needed().packages]));
    const copied = files.map(({ title }) => title.replace(/^.*\/|\.tsx?$/g, ""));
    const elsewhere = linked.flatMap((name) => withDependencies(name)).map((item) => item.name);
    expect([...copied, ...elsewhere]).toEqual(expect.arrayContaining(needed().items));
  });
});

describe("the tabs of an installation", () => {
  const files = (panel: Element) =>
    [...panel.querySelectorAll("li")].map((row) => ({
      title: row.querySelector("summary [dir=ltr]")?.textContent,
      source: row.querySelector("a")?.href,
      copy: row.querySelector("button")?.ariaLabel,
    }));

  it("say the same once they are opened, with every file to open and to copy", () => {
    const item = installed.find(({ id }) => id === "select") as DrawnItem;
    render(<InstallTabs item={item} />);
    for (const title of ["CLI", "Manual"] as const) {
      const before = readTab(item, title);
      fireEvent.click(screen.getByRole("tab", { name: title }));
      const panel = screen.getByRole("tabpanel", { name: title });
      const commands = [...panel.querySelectorAll("pre")].map((pre) => pre.textContent);
      expect(commands).toEqual(before.blocks);
      expect(files(panel)).toEqual(
        before.files.map((file) => ({
          ...file,
          copy: `Copy ${file.title.replace(/^.*\//, "")}`,
        })),
      );
    }
    cleanup();
  });
});

describe("the words of an installation", () => {
  const find = (id: string) => {
    const item = installed.find((each) => each.id === id);
    if (!item) throw new Error(`no piece is called ${id}`);
    return item;
  };

  it("say when npm hasn't got the piece", () => {
    vi.stubEnv("NPM_EXPORTS", ". ./button");
    expect(readTab(find("dialog"), "Package").text).toMatch(
      /^The version on npm doesn't have Dialog yet\./,
    );
    expect(readTab(find("button"), "Package").text).not.toContain("on npm yet");
    vi.unstubAllEnvs();
  });

  it("give the import as it stands after copying", () => {
    expect(readTab(find("dialog"), "CLI").blocks.join("\n")).toContain(
      'from "@/components/ui/dialog";',
    );
    expect(readTab(find("use-in-view"), "CLI").blocks).toContain(
      'import { useInView } from "@/hooks/use-in-view";',
    );
  });

  it("say what the CLI needs, and leave out the theme where it changes nothing", () => {
    expect(readTab(find("button"), "CLI").text).toContain(
      "Needs Tailwind CSS v4 and a components.json. First time?",
    );
    expect(readTab(find("button"), "Package").text).toContain("add the theme too");
    expect(readTab(find("use-in-view"), "Package").text).not.toContain("theme");
  });
});
