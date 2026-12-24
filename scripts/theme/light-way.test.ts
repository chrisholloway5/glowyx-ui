import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sourceLine } from "../../apps/docs/src/content/source-line.ts";
import { LineChart } from "../../packages/ui/src/components/charts/line-chart.js";
import { Aurora } from "../../packages/ui/src/components/effects/aurora.js";
import { Button } from "../../packages/ui/src/components/ui/button.js";
import { filesOf } from "../items/files.ts";

/** The light way into the package's CSS: theme-only.css, and one line for each piece an app uses. */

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

/** An app with glowyx-ui in its node_modules, where npm copies it to and pnpm links it from. */
function install(how: "copied" | "linked"): string {
  const app = mkdtempSync(join(folder, `${how}-`));
  const installed = join(app, "node_modules", "glowyx-ui");
  const home = how === "copied" ? installed : join(app, "node_modules", ".pnpm", "glowyx-ui");
  // Tailwind only looks for words, so the sources stand in for the build.
  for (const part of ["components", "hooks", "lib"]) {
    cpSync(join(src, part), join(home, "dist", part), {
      recursive: true,
      filter: (path) => !/\.test\.tsx?$/.test(path),
    });
  }
  for (const id of new Set(pieces.flatMap(filesOf))) {
    const from = ["tsx", "ts"].map((ending) => join(home, "dist", `${id}.${ending}`));
    renameSync(from.find(existsSync) ?? id, join(home, "dist", `${id}.js`));
  }
  for (const name of ["tokens.css", "theme-only.css", "theme.css"]) {
    cpSync(join(src, "styles", name), join(home, "dist", name));
  }
  writeFileSync(
    join(home, "package.json"),
    JSON.stringify({ name: "glowyx-ui", exports: { "./*.css": "./dist/*.css" } }),
  );
  if (home !== installed) symlinkSync(home, installed, "junction");
  mkdirSync(join(app, ".git"));
  writeFileSync(join(app, ".gitignore"), "node_modules\n");
  mkdirSync(join(app, "src"));
  writeFileSync(join(app, "src", "app.tsx"), '<main className="p-8 bg-primary" />');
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

const themeOnly = '@import "glowyx-ui/theme-only.css";';
/** Needed where the package is linked, as pnpm and workspaces do, and no harm where it isn't. */
const rest = '@source not "../node_modules/glowyx-ui";';
const lines = () => pieces.map((id) => sourceLine(filesOf(id)));

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "glowyx-light-"));
  copied = install("copied");
  light = utilities(compiled(copied, themeOnly, rest, ...lines()));
}, 180_000);
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("an app that uses three pieces", { timeout: 180_000 }, () => {
  it("gets every class they draw with, and none of the others'", () => {
    const whole = utilities(compiled(copied, '@import "glowyx-ui/theme.css";'));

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

  it("gets no more where the package is linked, with the line that leaves the rest out", () => {
    const linked = install("linked");
    expect(utilities(compiled(linked, themeOnly, rest, ...lines()))).toEqual(light);
    expect(utilities(compiled(copied, themeOnly, ...lines()))).toEqual(light);
    // Without it, it gets more than it needs, and nothing is missing.
    const more = utilities(compiled(linked, themeOnly, ...lines()));
    expect([...light].filter((name) => !more.has(name))).toEqual([]);
  });
});
