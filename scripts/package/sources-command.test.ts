import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { filesFor, usesOf } from "../../packages/ui/bin/sources.js";

/** `glowyx-ui sources`. What Tailwind makes of its file is in scripts/theme/light-way.test.ts. */

const command = join(import.meta.dirname, "..", "..", "packages", "ui", "bin", "glowyx-ui.js");
const made: string[] = [];
let app: string;

function put(path: string, text: string) {
  mkdirSync(dirname(join(app, path)), { recursive: true });
  writeFileSync(join(app, path), text);
}
const read = (path: string) => readFileSync(join(app, path), "utf8");
function run(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [command, ...args], {
    cwd: app,
    encoding: "utf8",
  });
  return { status, stdout: stdout.trim(), stderr: stderr.trim() };
}

beforeEach(() => {
  app = mkdtempSync(join(tmpdir(), "glowyx-sources-"));
  made.push(app);
  const home = "node_modules/glowyx-ui";
  const exports = {
    ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
    "./theme.css": { default: "./dist/theme.css" },
    "./button": { default: "./dist/components/ui/button.js" },
    "./icons/*": { default: "./dist/icons/*.js" },
  };
  put(`${home}/package.json`, JSON.stringify({ version: "9.9.9", exports }));
  put(
    `${home}/dist/index.js`,
    [
      'export { Button, buttonVariants } from "./components/ui/button.js";',
      'export { Menu as ActionMenu } from "./components/ui/menu.js";',
      'export { Glow } from "./components/effects/glow.js";',
    ].join("\n"),
  );
  put(
    `${home}/dist/components/ui/button.js`,
    'import { x } from "../../lib/x.js";\nimport { useState } from "react";\nexport { y } from "./link.js";',
  );
  put(`${home}/dist/components/ui/link.js`, 'import { Button } from "./button.js";');
  put(`${home}/dist/components/ui/menu.js`, 'const later = import("../../hooks/use-later.js");');
  put(`${home}/dist/components/effects/glow.js`, "");
  put(`${home}/dist/icons/heart.js`, 'import { icon } from "../lib/icon.js";');
  for (const file of ["lib/x", "lib/icon", "hooks/use-later"]) put(`${home}/dist/${file}.js`, "");
});
afterAll(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

describe("usesOf", () => {
  const uses = (code: string) => {
    const { names, paths, whole } = usesOf(code);
    return { names: [...names], paths: [...paths], whole };
  };
  const none = { names: [], paths: [], whole: false };

  it("takes a sentence in a readme for no import", () => {
    expect(uses("Put `<DirectionProvider>` from `glowyx-ui` around the page.")).toEqual(none);
    expect(uses("const ui = await import(`glowyx-ui`);").whole).toBe(true);
  });

  it.each([
    ['import { Button, Card as Box } from "glowyx-ui";', ["Button", "Card"]],
    ["import {\n  Button,\n  Card,\n} from 'glowyx-ui'", ["Button", "Card"]],
    ['export { Button } from "glowyx-ui"', ["Button"]],
    ['import { type ButtonProps, Button } from "glowyx-ui"', ["Button"]],
    ['import { type } from "glowyx-ui"', ["type"]],
    ['import { type as kind } from "glowyx-ui"', ["type"]],
    ['import { importMap, exportCsv } from "glowyx-ui"', ["importMap", "exportCsv"]],
    ['import{Button}from"glowyx-ui"', ["Button"]],
    ['import {\n  // Card,\n  Button, /* the main one */\n} from /* us */ "glowyx-ui"', ["Button"]],
    ['const at = "https://a.b"; import { Button } from // us\n  "glowyx-ui"', ["Button"]],
    ['// import { Card } from "glowyx-ui"', ["Card"]],
    [
      'import { useState } from "react";\nimport { Button } from "glowyx-ui";\nimport { Card } from "glowyx-ui";',
      ["Button", "Card"],
    ],
  ])("finds the names in %j", (code, names) => {
    expect(uses(code)).toEqual({ ...none, names });
  });

  it.each([
    ['import { Button } from "glowyx-ui/button"', ["button"]],
    ['const Chart = lazy(() => import("glowyx-ui/line-chart"));', ["line-chart"]],
    ['import(/* webpackChunkName: "chart" */ "glowyx-ui/line-chart")', ["line-chart"]],
    ["const { HeartIcon } = require('glowyx-ui/icons/heart')", ["icons/heart"]],
    ['import(\n  // @ts-expect-error\n  "glowyx-ui/button")', ["button"]],
    [
      'const at = "https://a.b"; import( // see https://a.b\r\n  /* here */ // too\r\n  "glowyx-ui/button")',
      ["button"],
    ],
    ['import "glowyx-ui/theme.css"', ["theme.css"]],
  ])("finds the paths in %j", (code, paths) => {
    expect(uses(code)).toEqual({ ...none, paths });
  });

  it.each([
    'import * as Glowyx from "glowyx-ui"',
    'export * from "glowyx-ui"',
    'const { Button } = await import("glowyx-ui")',
    'const all = require("glowyx-ui")',
    'const all = await import(\n  // a late import\n  "glowyx-ui")',
    'import { Button } from // the import\n  "glowyx-ui"',
    'Take the button from "glowyx-ui"',
    'import {\n  // import { Card }\n  Button } from "glowyx-ui"',
    'import {\n  Button,\n  // import types from the package too\n  Card,\n} from "glowyx-ui"',
    'import {\n  Button, /* import types too */\n  Card } from "glowyx-ui"',
    'import {\n  Button,\n  // import type {\n  Card,\n} from "glowyx-ui"',
    'import {\n  Button,\n  // import {\n  Card,\n} from "glowyx-ui"',
    'import { "a name" as Button } from "glowyx-ui"',
  ])("takes %j for the whole package", (code) => {
    expect(uses(code)).toEqual({ ...none, whole: true });
  });

  it("stays quick in a long line full of addresses", () => {
    const code = `[${'"https://a.b", "glowyx-ui", '.repeat(2000)}]`;
    const start = performance.now();
    expect(uses(code)).toEqual(none);
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it.each([
    'import type { ButtonProps } from "glowyx-ui"',
    'export type { ButtonProps } from "glowyx-ui"',
    'import type {\n  // The button\n  ButtonProps,\n} from "glowyx-ui"',
    'import type{ButtonProps}from"glowyx-ui"',
    'fetch("https://a.b", "glowyx-ui")',
    'import "glowyx-ui"',
    'export default { transpilePackages: ["glowyx-ui"] }',
    'import { Button } from "glowyx-ui-extras"',
    'import { Button } from "@someone/glowyx-ui"',
    "// glowyx-ui",
  ])("finds nothing in %j", (code) => {
    expect(uses(code)).toEqual(none);
  });
});

describe("filesFor", () => {
  const files = (names: string[], paths: string[] = []) =>
    filesFor(join(app, "node_modules/glowyx-ui"), { names: new Set(names), paths: new Set(paths) });

  it("follows what a file imports, once round a circle and into what comes later", () => {
    const button = ["components/ui/button.js", "components/ui/link.js", "lib/x.js"];
    expect(files(["Button"])).toEqual(button);
    expect(files([], ["button"])).toEqual(button);
    expect(files(["ActionMenu"])).toEqual(["components/ui/menu.js", "hooks/use-later.js"]);
  });

  it("leaves out types, stylesheets, drawings and what isn't there", () => {
    expect(files(["ButtonProps"], ["theme.css", "nothing"])).toEqual([]);
    expect(files([], ["icons/heart"])).toEqual(["lib/icon.js"]);
  });
});

describe("the command", () => {
  it("writes the files that the app's code uses, and nothing when it is right already", () => {
    put("src/deep/page.tsx", 'import { Glow } from "glowyx-ui";');
    put("content/post.mdx", 'import { ActionMenu } from "glowyx-ui";');
    for (const folder of ["node_modules/other", ".next", "dist", "public"]) {
      put(`${folder}/a.js`, 'import { Button } from "glowyx-ui";');
    }
    put("src/notes.txt", 'import { Button } from "glowyx-ui";');

    expect(run("sources", "src/styles/glowyx-ui.css")).toEqual({
      status: 0,
      stdout: "glowyx-ui sources: 3 files, in src/styles/glowyx-ui.css",
      stderr: "",
    });
    expect(read("src/styles/glowyx-ui.css").split("*/\n")[1]?.split("\n")).toEqual([
      '@source not "../../node_modules/glowyx-ui";',
      '@source "../../node_modules/glowyx-ui/dist/components/effects/glow.js";',
      '@source "../../node_modules/glowyx-ui/dist/components/ui/menu.js";',
      '@source "../../node_modules/glowyx-ui/dist/hooks/use-later.js";',
      "",
    ]);

    const when = () => statSync(join(app, "src/styles/glowyx-ui.css")).mtimeMs;
    const before = when();
    expect(run("sources", "src/styles/glowyx-ui.css").status).toBe(0);
    expect(when()).toBe(before);
  });

  it("reads .md files, which some sites take for MDX", () => {
    put("docs/intro.md", '# Hello\n\nimport { Glow } from "glowyx-ui";\n\n<Glow />\n');
    expect(run("sources", "used.css").stdout).toContain(" 1 files");
  });

  it("leaves out what a build writes in the app's folder, and reads such names deeper down", () => {
    for (const name of ["dist", "build", "out", "public", "coverage"]) {
      put(`${name}/a.js`, 'import { ActionMenu } from "glowyx-ui";');
    }
    expect(run("sources", "used.css").stdout).toContain(" 0 files");
    // Deeper down it can be an address of the site, or a folder of the code.
    for (const file of ["app/coverage/page.tsx", "src/pages/public/index.tsx", "app/build/x.ts"]) {
      put(file, 'import { Glow } from "glowyx-ui";');
      expect(run("sources", "used.css").stdout, file).toContain(" 1 files");
      rmSync(join(app, file));
    }
    put("shared/public/card.tsx", 'import { Glow } from "glowyx-ui";');
    expect(run("sources", "used.css", "--from", "shared").stdout).toContain(" 1 files");
  });

  it("reads other folders instead, and finds the package above the app", () => {
    put("shared/ui.ts", 'export { Button } from "glowyx-ui";');
    put("apps/web/page.tsx", 'import { Glow } from "glowyx-ui";');
    const root = app;
    app = join(root, "apps", "web");
    expect(run("sources", "glowyx-ui.css", "--from", ".", "--from", "../../shared").stdout).toBe(
      "glowyx-ui sources: 4 files, in glowyx-ui.css",
    );
    expect(read("glowyx-ui.css")).toContain('@source not "../../node_modules/glowyx-ui";\n');
  });

  it("follows a link to a folder, once round a circle, and passes one that leads nowhere", () => {
    put("real/ui/deep/card.tsx", 'import { Glow } from "glowyx-ui";');
    put("web/src/page.tsx", "");
    // The circle leads to the app too, and what a build wrote there stays out.
    put("web/dist/page.js", 'require("glowyx-ui")');
    const root = app;
    app = join(root, "web");
    const link = (from: string, to: string) =>
      symlinkSync(join(root, to), join(root, from), "junction");
    link("web/node_modules", "node_modules");
    link("web/src/shared", "real/ui");
    link("web/src/gone", "nowhere");
    link("web/src/self", "web/src/self");
    link("real/ui/deep/up", "real/ui");
    link("real/ui/back", "web");
    expect(run("sources", "used.css")).toEqual({
      status: 0,
      stdout: "glowyx-ui sources: 1 files, in used.css",
      stderr: "",
    });
  });

  it("names every folder with --all, and when a file imports all there is", () => {
    put("page.tsx", 'import * as Ui from "glowyx-ui";');
    expect(run("sources", "all.css", "--all").stdout).toBe(
      "glowyx-ui sources: every component, in all.css",
    );
    expect(run("sources", "used.css").stdout).toBe(
      "glowyx-ui sources: every component, because page.tsx imports the whole package, in used.css",
    );
    expect(read("used.css")).toBe(read("all.css"));
    expect(read("all.css").match(/(?<=dist\/).+(?=";)/g)).toEqual([
      "components/effects/*.js",
      "components/ui/*.js",
      "hooks/*.js",
      "lib/*.js",
    ]);
  });

  it("never writes over a stylesheet of somebody's own", () => {
    put("app/globals.css", '@import "tailwindcss";');
    expect(run("sources", "app/globals.css")).toEqual({
      status: 1,
      stdout: "",
      stderr:
        "glowyx-ui: app/globals.css is a stylesheet of yours. Name one that may be written over\nSee glowyx-ui --help",
    });
    expect(read("app/globals.css")).toBe('@import "tailwindcss";');
    // An empty one is made for it, and so is its own with the line ends of Windows.
    put("app/glowyx-ui.css", "");
    expect(run("sources", "app/glowyx-ui.css").status).toBe(0);
    put("app/glowyx-ui.css", read("app/glowyx-ui.css").replaceAll("\n", "\r\n"));
    expect(run("sources", "app/glowyx-ui.css").status).toBe(0);
  });

  it.each([
    [["sources"], "Name one stylesheet to write"],
    [["sources", "a.css", "b.css"], "Name one stylesheet to write"],
    [["sources", "a.ts"], "a.ts isn't a stylesheet: its name has to end in .css"],
    [["sources", "a.css", "--from", "nowhere"], "There is no folder nowhere"],
    [["source", "a.css"], "There is no command source"],
  ])("says what is wrong with %j", (args, message) => {
    expect(run(...args)).toEqual({
      status: 1,
      stdout: "",
      stderr: `glowyx-ui: ${message}\nSee glowyx-ui --help`,
    });
  });

  it("asks for the package where it isn't", () => {
    rmSync(join(app, "node_modules"), { recursive: true });
    expect(run("sources", "a.css").stderr).toContain("glowyx-ui isn't in node_modules");
  });

  it("explains itself, and tells its version", () => {
    for (const args of [[], ["--help"], ["sources", "-h"]]) {
      expect(run(...args)).toMatchObject({ status: 0, stderr: "" });
      expect(run(...args).stdout).toContain("glowyx-ui sources <file.css>");
      // An app/ beside src/ would hide src/app from Next.js.
      expect(run(...args).stdout).toContain("src/app/glowyx-ui.css if your app is in src");
    }
    const manifest = readFileSync(join(dirname(command), "..", "package.json"), "utf8");
    expect(run("--version").stdout).toBe(JSON.parse(manifest).version);
  });
});
