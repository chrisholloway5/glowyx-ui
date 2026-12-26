import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { writeSources } from "../../packages/ui/bin/sources.js";
import { LineChart } from "../../packages/ui/src/components/charts/line-chart.js";
import { Aurora } from "../../packages/ui/src/components/effects/aurora.js";
import { Button } from "../../packages/ui/src/components/ui/button.js";
import { filesOf } from "../items/files.ts";

/** The light way into the package's CSS: theme-only.css, and a line for each file that an app uses. */

const repo = join(import.meta.dirname, "..", "..");
const src = join(repo, "packages", "ui", "src");

/** The three pieces of the app, each in a few of its looks. */
const drawn = [
  h(Button, null, "Save"),
  h(Button, { variant: "outline", size: "sm", loading: true }, "Send"),
  h(LineChart<{ month: string; orders: number }>, {
    data: [
      { month: "January", orders: 12 },
      { month: "February", orders: 30 },
    ],
    index: "month",
    series: [{ key: "orders", label: "Orders" }],
    label: "Orders",
  }),
  h(Aurora, { key: "aurora" }),
];
const pieces = ["button", "line-chart", "aurora"];

let folder: string;
/** The utilities of an app that copied the package and names its three pieces. */
let light: Set<string>;
let copied: string;

/** Where the package lies: npm copies it to node_modules, pnpm links it from there, and some keep it as a folder. */
const homes = {
  copied: "node_modules/glowyx-ui",
  linked: "node_modules/.pnpm/glowyx-ui",
  kept: "vendor/glowyx-ui",
};

/** The page of an app that uses the three pieces. */
const page = `
import { Aurora, Button, type ButtonProps } from "glowyx-ui";
import { LineChart } from "glowyx-ui/line-chart";
<main className="p-8 bg-primary" />
`;

/** An app with glowyx-ui in it. */
function install(how: keyof typeof homes): string {
  const app = mkdtempSync(join(folder, `${how}-`));
  const installed = join(app, homes.copied);
  const home = join(app, homes[how]);
  // Tailwind only looks for words, so the sources stand in for the build.
  for (const part of ["components", "hooks", "lib"]) {
    cpSync(join(src, part), join(home, "dist", part), {
      recursive: true,
      filter: (path) => !/\.test\.tsx?$/.test(path),
    });
  }
  cpSync(join(src, "index.ts"), join(home, "dist", "index.ts"));
  for (const file of readdirSync(join(home, "dist"), { recursive: true, encoding: "utf8" })) {
    if (!/\.tsx?$/.test(file)) continue;
    renameSync(join(home, "dist", file), join(home, "dist", file.replace(/\.tsx?$/, ".js")));
  }
  for (const name of ["tokens.css", "theme-only.css", "theme.css"]) {
    cpSync(join(src, "styles", name), join(home, "dist", name));
  }
  cpSync(join(src, "..", "package.json"), join(home, "package.json"));
  if (how !== "copied") {
    mkdirSync(join(app, "node_modules"), { recursive: true });
    symlinkSync(home, installed, "junction");
  }
  mkdirSync(join(app, ".git"));
  writeFileSync(join(app, ".gitignore"), "node_modules\n");
  mkdirSync(join(app, "src"));
  writeFileSync(join(app, "src", "app.tsx"), page);
  return app;
}

/** What Tailwind makes of the app's stylesheet, `src/index.css`. */
function compiled(app: string, ...lines: string[]): string {
  const tailwind = join(repo, "node_modules", "tailwindcss", "index.css").replaceAll("\\", "/");
  writeFileSync(join(app, "src", "index.css"), [`@import "${tailwind}";`, ...lines, ""].join("\n"));
  const cli = join(repo, "node_modules", "@tailwindcss", "cli", "dist", "index.mjs");
  const run = spawnSync(process.execPath, [cli, "-i", "src/index.css", "-o", "out.css"], {
    cwd: app,
    encoding: "utf8",
  });
  if (run.status !== 0) throw new Error(run.stderr);
  return readFileSync(join(app, "out.css"), "utf8");
}

/** The names of the utilities in a stylesheet, those inside a `:where()` or an `@media` too. */
function utilities(css: string): Set<string> {
  const layer = css.slice(css.indexOf("@layer utilities {"));
  const rules = layer.slice(0, layer.indexOf("\n}"));
  const selectors = Array.from(rules.matchAll(/^ *(\S.*) \{$/gm), ([, selector = ""]) => selector);
  return new Set(
    selectors
      .flatMap((selector) => selector.match(/(?<!\\)\.(\\.|[\w-])+/g) ?? [])
      .map((name) => name.slice(1).replace(/\\(.)/g, "$1")),
  );
}

const themeAndClasses = '@import "glowyx-ui/theme.css";';
const themeOnly = '@import "glowyx-ui/theme-only.css";';
/** Needed where the package is linked, as pnpm and workspaces do, and no harm where it isn't. */
const rest = '@source not "../node_modules/glowyx-ui";';
const linesOf = (id: string) =>
  filesOf(id).map((file) => `@source "../node_modules/glowyx-ui/dist/${file}.js";`);
const lines = () => pieces.flatMap(linesOf);

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "glowyx-light-"));
  copied = install("copied");
  light = utilities(compiled(copied, themeOnly, rest, ...lines()));
}, 180_000);
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("an app that uses three pieces", { timeout: 180_000 }, () => {
  it("gets every class they draw with, and none of the others'", () => {
    const whole = utilities(compiled(copied, themeAndClasses));

    const html = drawn.map((element) => renderToStaticMarkup(element)).join("");
    const used = new Set(
      Array.from(html.matchAll(/class="([^"]*)"/g), ([, names = ""]) =>
        names.replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&amp;", "&").split(" "),
      ).flat(),
    );
    // glowyx is a mark that other pieces' classes ask for, and no class with a style.
    const styled = [...used].filter((name) => name !== "glowyx" && whole.has(name));
    expect(styled.length).toBeGreaterThan(40);
    expect(styled.filter((name) => !light.has(name))).toEqual([]);

    // Classes of Table and Textarea, whose files are in Button's folder.
    for (const name of ["border-separate", "field-sizing-content"]) {
      expect([name, whole.has(name), light.has(name)]).toEqual([name, true, false]);
    }
    expect(light.size).toBeLessThan(whole.size / 2);
  });

  it("gets the theme's colours and corners for classes of its own, with no piece at all", () => {
    const css = compiled(copied, themeOnly);
    expect([...utilities(css)].sort()).toEqual(["bg-primary", "p-8"]);
    expect(css).toMatch(/\.bg-primary \{\s*background-color: var\(--primary\);/);
    expect(css).toContain("--primary: var(--glowyx-light-primary, oklch(");
  });

  // In these numbers: Getting started, "With Tailwind, only what you use".
  it("has under 10 kB with Button alone, and more than 150 kB with every piece's classes", () => {
    const kilobytes = (css: string) => gzipSync(css).length / 1000;
    const button = compiled(copied, themeOnly, rest, ...linesOf("button"));
    expect(kilobytes(button)).toBeLessThan(10);
    expect(kilobytes(compiled(copied, themeAndClasses))).toBeGreaterThan(150);
  });

  it("gets no more where the package is linked, with the line that leaves the rest out", () => {
    const linked = install("linked");
    expect(utilities(compiled(linked, themeOnly, rest, ...lines()))).toEqual(light);
    expect(utilities(compiled(copied, themeOnly, ...lines()))).toEqual(light);
    // Without it, it gets more than it needs, and nothing is missing.
    const more = utilities(compiled(linked, themeOnly, ...lines()));
    expect([...light].filter((name) => !more.has(name))).toEqual([]);
  });
});

describe("an app that lets the command name its files", { timeout: 180_000 }, () => {
  const written = '@import "./glowyx-ui.css";';
  const all = { out: "src/glowyx-ui.css", all: true };

  it("gets what it would with a line for each piece, linked or not", () => {
    for (const app of [copied, install("linked")]) {
      expect(writeSources({ app, out: "src/glowyx-ui.css" })).toMatch(
        /^glowyx-ui sources: \d+ files,/,
      );
      expect(utilities(compiled(app, themeOnly, written))).toEqual(light);
    }
  });

  it("gets every piece's while somebody works on it", () => {
    expect(writeSources({ app: copied, ...all })).toBe(
      "glowyx-ui sources: every component, in src/glowyx-ui.css",
    );
    expect(utilities(compiled(copied, themeOnly, written))).toEqual(
      utilities(compiled(copied, themeAndClasses)),
    );
  });
});

describe("an app that takes the classes of every piece", { timeout: 180_000 }, () => {
  it("gets them from a folder of its own too, which Tailwind would read without being told", () => {
    const whole = utilities(compiled(copied, themeAndClasses));
    expect(whole.size).toBeGreaterThan(5000);
    const kept = install("kept");
    expect(utilities(compiled(kept, themeAndClasses))).toEqual(whole);
    expect(utilities(compiled(kept, '@import "../vendor/glowyx-ui/dist/theme.css";'))).toEqual(
      whole,
    );
  });

  it("has a line for every folder with classes", () => {
    const theme = readFileSync(join(src, "styles", "theme.css"), "utf8");
    const folders = readdirSync(join(src, "components")).map((name) => `components/${name}`);
    expect(
      Array.from(theme.matchAll(/^@source "\.\/(.+)\/\*\.js";$/gm), ([, name]) => name),
    ).toEqual([...folders, "hooks", "lib"]);
  });

  // `@source not` and `@source inline()` came with 4.1: an earlier Tailwind takes them for a path without
  // quotes. 4.0.6 does not know `--theme(… inline)`, and looks for a variable with that whole name.
  // Each stops the build of the app, unless the last one has a value behind its comma.
  it("has no line that stops Tailwind 4.0", () => {
    const read = (name: string): string => {
      const css = readFileSync(join(src, "styles", name), "utf8");
      const imported = Array.from(css.matchAll(/^@import "\.\/(.+)";$/gm), ([, file = ""]) => file);
      return [css, ...imported.map(read)].join("\n");
    };
    const theme = read("theme.css");
    expect(theme).toContain("--primary: ");
    expect(theme.match(/@source (?!").*/g) ?? []).toEqual([]);
    expect(theme.match(/--theme\([^,)]*\binline\)/g) ?? []).toEqual([]);
  });
});
