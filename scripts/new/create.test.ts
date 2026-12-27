import { spawnSync } from "node:child_process";
import { cpSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { Kind } from "../../apps/docs/src/content/item.ts";
import { kinds } from "../../apps/docs/src/content/kinds.ts";
import { type Library, loadLibrary, moduleOf } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { entry, folderOf } from "../items/made-up.ts";
import { serverSafeProblems } from "../package/server-safe.ts";
import { parseTokens } from "../registry/lib.ts";
import { lastRelease } from "../release/contents.ts";
import { versionAfter } from "../roadmap/plan.ts";
import { newPiece, titleOf, toDos } from "./create.ts";

const library = await loadLibrary();
const { read } = library;

/** One piece of each kind, and of each kind of effect. */
const pieces: [Kind, string, string?][] = [
  ["component", "sample-part", "layout"],
  ["chart", "sample-chart"],
  ["effect", "sample-text", "text-effects"],
  ["effect", "sample-light", "background-effects"],
  ["effect", "sample-pull", "interactive-effects"],
  ["icon", "sample-icon"],
  ["hook", "use-sample"],
  ["block", "sample-page", "app-templates"],
  ["block", "sample-section", "website-templates"],
  ["template", "sample-site"],
  ["theme", "theme-sample"],
  ["font", "sample-font"],
  ["lib", "sample-words"],
  ["lib", "use-sample-words"],
];
const written = pieces.map(([kind, id, category]) => newPiece(library, kind, id, { category }));

describe("newPiece", () => {
  it("writes the files of each kind", () => {
    const paths = Object.fromEntries(
      pieces.map(([, id], i) => [id, written[i]?.map(([path]) => path).sort()]),
    );
    expect(new Set(pieces.map(([kind]) => kind)).size).toBe(Object.keys(kinds).length);
    expect(paths["sample-part"]).toEqual([
      ".changeset/sample-part.md",
      "apps/docs/src/content/items/sample-part.ts",
      "apps/docs/src/examples/sample-part-basic.tsx",
      "apps/docs/src/variants/sample-part.tsx",
      "packages/ui/src/components/ui/sample-part.test.tsx",
      "packages/ui/src/components/ui/sample-part.tsx",
    ]);
    // The package holds no section, so its changelog has nothing to say of one.
    expect(paths["sample-page"]).toEqual([
      "apps/docs/src/blocks/sample-page/sample-page.test.tsx",
      "apps/docs/src/blocks/sample-page/sample-page.tsx",
      "apps/docs/src/content/items/sample-page.ts",
    ]);
    // A section has its words in a file of their own.
    expect(paths["sample-section"]).toContain(
      "apps/docs/src/blocks/sample-section/sample-section-data.tsx",
    );
    // A whole template is a project, and sync writes the rest of its files.
    expect(paths["sample-site"]).toEqual([
      "apps/docs/src/content/items/sample-site.ts",
      "templates/sample-site/README.md",
      "templates/sample-site/app/globals.css",
      "templates/sample-site/app/icon.svg",
      "templates/sample-site/app/layout.tsx",
      "templates/sample-site/app/not-found.tsx",
      "templates/sample-site/app/page.tsx",
      "templates/sample-site/content/site.ts",
    ]);
    expect(paths["theme-sample"]).toEqual([
      ".changeset/theme-sample.md",
      "apps/docs/src/content/items/theme-sample.ts",
      "packages/ui/src/themes/theme-sample.css",
    ]);
    // Shared code is nobody's news.
    expect(paths["sample-words"]).toEqual([
      "apps/docs/src/content/items/sample-words.ts",
      "packages/ui/src/lib/sample-words.test.ts",
      "packages/ui/src/lib/sample-words.ts",
    ]);
    expect(paths["use-sample-words"]).toContain("packages/ui/src/hooks/use-sample-words.ts");
  });

  it("says that a template comes with the version that is being built", () => {
    const next = versionAfter(library, lastRelease(library).version);
    const site = written[pieces.findIndex(([, id]) => id === "sample-site")] ?? [];
    const [, text] = site.find(([path]) => path.endsWith("items/sample-site.ts")) ?? [];
    expect(text).toContain(`since: "${next}",`);
  });

  it("names what is left to write, with its line", () => {
    for (const files of written) {
      const all = toDos(files);
      expect(all.length).toBeGreaterThan(0);
      expect(all).toHaveLength(files.flatMap(([, text]) => text.match(/TODO:/g) ?? []).length);
      // Nothing of the code around the words.
      expect(all.filter((line) => /["'`,;(){}[\]]$/.test(line))).toEqual([]);
    }
    const files: [string, string][] = [
      [
        "a.ts",
        '// TODO: make it.\nconst a = {\n  b: "TODO: say it.",\n  c: ["TODO: name them"],\n};',
      ],
      ["b.css", "/* B: TODO: say it. */"],
    ];
    expect(toDos(files)).toEqual([
      "a.ts:1 make it.",
      "a.ts:3 say it.",
      "a.ts:4 name them",
      "b.css:1 say it.",
    ]);
  });

  it("starts a theme with every token of the default one", () => {
    const [, css = ""] = written.flat().find(([path]) => path.endsWith("theme-sample.css")) ?? [];
    const { "glow-dark": _, ...light } = parseTokens(
      read("packages/ui/src/styles/tokens.css"),
    ).light;
    // The tones' colours under the pointer as well, which the default theme states elsewhere.
    const more = Object.keys(parseTokens(css).light).filter((name) => !(name in light));
    expect(more.sort()).toEqual([
      "destructive-active",
      "destructive-hover",
      "primary-active",
      "primary-hover",
    ]);
    expect(parseTokens(css).light).toMatchObject(light);
    expect(Object.keys(parseTokens(css).dark)).toHaveLength(Object.keys(light).length + 3);
    expect(css).toContain("\n  .theme-sample {");
    expect(css).not.toContain("color-scheme");
  });

  it("writes nothing for a name or a kind that can't be", () => {
    const make =
      (kind: string, id: string, given = {}) =>
      () =>
        newPiece(library, kind, id, given);
    expect(make("widget", "a")).toThrow(/^no kind is called "widget"\. There are component, chart/);
    expect(make("chart", "Pie")).toThrow(/^"Pie" can't be an id/);
    expect(make("hook", "open")).toThrow('the id of a hook starts with "use-": "use-open"');
    // Under another name no test would measure its contrast.
    expect(make("theme", "ocean")).toThrow('the id of a theme starts with "theme-": "theme-ocean"');
    expect(make("font", "button")).toThrow('"button" is taken: it is a component, "Button"');
    expect(make("component", "made-up-picker")).toThrow(
      /^a component needs --category, one of forms, dates, /,
    );
    expect(make("effect", "rain", { category: "forms" })).toThrow(
      /^an effect needs --category, one of text-effects, /,
    );
    expect(make("chart", "pie", { category: "charts" })).toThrow("a chart has one category");
    expect(make("chart", "pie", { title: 'The "pie"' })).toThrow("a title has no quotes");
  });

  it("refuses an id whose name in code is taken", async () => {
    const make = (kind: string, id: string, category?: string) => () =>
      newPiece(library, kind, id, { category });
    expect(make("component", "map", "media")).toThrow(
      '"map" can\'t be the id of a component: in code it is Map, and JavaScript has that already',
    );
    expect(make("block", "error", "app-templates")).toThrow(/in code it is Error/);
    expect(make("lib", "parse-int")).toThrow(/in code it is parseInt/);
    expect(make("lib", "switch-case")).not.toThrow();
    expect(make("lib", "delete")).toThrow(/in code it is delete/);
    // A theme and a font have no name in code, and a browser's own names are free.
    expect(make("font", "date")).not.toThrow();
    const made = await loadLibrary(folderOf(entry("lib", "grid-2")));
    expect(() => newPiece(made, "component", "image", { category: "media" })).not.toThrow();
    expect(() => newPiece(made, "lib", "grid2")).toThrow(
      '"grid2" is too near to "grid-2": in code both are grid2',
    );
  });

  it("never writes over a file", async () => {
    const example = "apps/docs/src/examples/pie-basic.tsx";
    const made: Library = await loadLibrary(folderOf({ ...entry("lib", "a"), [example]: "" }));
    expect(() => newPiece(made, "chart", "pie")).toThrow(`${example}: is there already`);
  });
});

it("makes a title from an id, as each kind has them", () => {
  expect(titleOf("component", "date-picker")).toBe("Date Picker");
  expect(titleOf("hook", "use-in-view")).toBe("useInView");
  expect(titleOf("block", "price-list")).toBe("Price list");
  expect(titleOf("theme", "theme-high-noon")).toBe("High Noon");
});

describe("a new piece of every kind", () => {
  // A copy of the repository with all of them in it, on the packages that are installed here.
  const tree = folderOf(Object.fromEntries(written.flat()));
  const packages = join(tree, "node_modules");
  symlinkSync(join(repo, "node_modules"), packages, "junction");
  for (const path of [
    ".gitignore",
    "biome.json",
    "docs/roadmap",
    "package.json",
    "registry.json",
    "README.md",
    "ROADMAP.md",
    "tsconfig.base.json",
    "vitest.config.ts",
    "wiki",
    "scripts",
    "apps/docs/src",
    "apps/docs/package.json",
    "apps/docs/tsconfig.json",
    "apps/docs/tsconfig.typecheck.json",
    "packages/ui/icons",
    "packages/ui/src",
    "packages/ui/test",
    "packages/ui/CHANGELOG.md",
    "packages/ui/package.json",
    "packages/ui/README.md",
    "packages/ui/tsconfig.json",
    "templates",
  ]) {
    // A template that was tried here has its packages and its build in it.
    const filter = (from: string) => !/[\\/](?:node_modules|\.next|out)$/.test(from);
    cpSync(join(repo, path), join(tree, path), { recursive: true, filter });
  }
  afterAll(() => {
    // The link goes first and alone, so that nothing reaches what it leads to.
    if (process.platform === "win32") rmdirSync(packages);
    else unlinkSync(packages);
    rmSync(tree, { recursive: true, force: true });
  });
  const run = (script: string, ...args: string[]) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [script, ...args], {
      cwd: tree,
      encoding: "utf8",
      env: { ...process.env, NODE_OPTIONS: "", VITEST: undefined },
    });
    return status === 0 ? "" : `${stdout}${stderr}`;
  };

  const isUnstarted = (said: string) =>
    said.includes("Failed to start threads worker") && !said.includes(" FAIL ");

  const name = "passes sync, the linter, the types, the build's rules and all tests as it is";
  it(name, { timeout: 1_200_000 }, async () => {
    expect(run("scripts/sync/run.ts")).toBe("");
    const loaded = await loadLibrary(tree);
    const files = written.flat().map(([path]) => path);
    const code = files.filter((path) => !path.endsWith(".md"));
    expect(run("node_modules/@biomejs/biome/bin/biome", "check", ...code)).toBe("");
    const tsc = "node_modules/typescript/bin/tsc";
    expect(run(tsc, "--noEmit", "-p", "packages/ui")).toBe("");
    expect(run(tsc, "--noEmit", "-p", "apps/docs/tsconfig.typecheck.json")).toBe("");
    // What npm run build asks of the files that a server renders. The build keeps their imports as they are.
    const { sources, read: readNew } = loaded;
    const scripts = sources.map((path) => [`dist/${moduleOf(path)}.js`, readNew(path)] as const);
    const safe = readNew("scripts/package/server-safe-list.ts").matchAll(/"(dist\/.+?)"/g);
    expect(
      serverSafeProblems(
        new Map(scripts),
        Array.from(safe, ([, path = ""]) => path),
      ),
    ).toEqual([]);
    // One to-do is done here, because the docs' tests count the keywords.
    for (const [path, text] of written.flat()) {
      const done = text.replace(/keywords: \[[^\]]*\]/, 'keywords: ["one", "two", "three"]');
      if (done !== text) writeFileSync(join(tree, path), done);
    }
    const tests = files.filter((path) => path.includes(".test."));
    // One worker for all: this runs beside the other tests, which have theirs. On a machine that is
    // full, Vitest can give up on a worker before it has started, which says nothing about a piece.
    const options = ["--pool=threads", "--maxWorkers=1", "--no-isolate"];
    const passes = (...args: string[]) => {
      const vitest = () => run("node_modules/vitest/vitest.mjs", "run", ...options, ...args);
      let said = vitest();
      for (let again = 0; again < 2 && isUnstarted(said); again++) said = vitest();
      expect(said).toBe("");
    };
    // The second holds for every entry.
    passes(...tests, "apps/docs/src/content/items.test.ts");
    // Of the drawings only the new ones: those of the whole library take minutes, and have a test of their own.
    const drawn = files.flatMap((path) => /variants\/([\w-]+)\.tsx$/.exec(path)?.[1] ?? []);
    expect(drawn).not.toEqual([]);
    passes("apps/docs/src/variants", "-t", `^(${drawn.join("|")}) draws|^every piece`);
  });
});
