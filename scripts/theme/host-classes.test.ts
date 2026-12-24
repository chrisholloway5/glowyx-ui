import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compile } from "@tailwindcss/node";
import { JSDOM } from "jsdom";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseCorners } from "../registry/lib.ts";

const repo = join(import.meta.dirname, "..", "..");
const src = join(repo, "packages", "ui", "src");
/** A path as a CSS string takes it on every platform. */
const cssPath = (...parts: string[]) => join(...parts).replaceAll("\\", "/");
const tailwind = `@import "${cssPath(repo, "node_modules", "tailwindcss", "index.css")}";`;
const theme = `@import "${cssPath(src, "styles", "theme.css")}";`;

/** An app with a `dark:` class of its own, compiled as its own Tailwind would. */
describe("an app's own dark: classes", () => {
  let app: string;
  beforeAll(() => {
    app = mkdtempSync(join(tmpdir(), "glowyx-host-"));
    writeFileSync(join(app, "index.html"), '<p class="p-4 dark:bg-black">Hello</p>');
  });
  afterAll(() => rmSync(app, { recursive: true, force: true }));

  /** The rule Tailwind writes for the app's `dark:bg-black`, minified. */
  function darkRule(...lines: string[]): string | undefined {
    const input = join(app, "app.css");
    const output = join(app, "out.css");
    writeFileSync(input, lines.join("\n"));
    const cli = join(repo, "node_modules", "@tailwindcss", "cli", "dist", "index.mjs");
    const run = spawnSync(process.execPath, [cli, "-i", input, "-o", output, "--minify"], {
      cwd: app,
      encoding: "utf8",
    });
    if (run.status !== 0) throw new Error(run.stderr);
    const css = readFileSync(output, "utf8");
    return /(?:@media[^{}]*\{)?\.dark\\:bg-black[^{}]*\{[^{}]*\}/.exec(css)?.[0];
  }

  it("keep following the system when our theme is imported, before or after Tailwind", () => {
    const alone = darkRule(tailwind);
    expect(alone).toMatch(/^@media \(prefers-color-scheme:dark\)\{\.dark\\:bg-black\{/);
    expect(darkRule(tailwind, theme)).toBe(alone);
    expect(darkRule(theme, tailwind)).toBe(alone);
  }, 30_000);

  it("follow the `dark` class when the app says so itself", () => {
    const line = "@custom-variant dark (&:where(.dark, .dark *));";
    const alone = darkRule(tailwind, line);
    expect(alone).toMatch(/^\.dark\\:bg-black:where\(\.dark,\.dark \*\)\{/);
    expect(darkRule(tailwind, theme, line)).toBe(alone);
    expect(darkRule(theme, tailwind, line)).toBe(alone);
  }, 30_000);
});

// Tailwind lets an app give its sizes in plain CSS, as `:root { --text-sm: 0.8rem }`, and classes such as
// `theme-container` are common. A rule of ours for such a class would take the app's sizes back.
describe("an app's own text sizes", () => {
  it.each(["theme.css", "theme-only.css"])(
    "hold with %s, whatever its classes are called",
    (name) => {
      const css = readFileSync(join(src, "styles", name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      const [selectors = "", ...more] = Array.from(
        css.matchAll(/([^{}]+)\{\s*--text-/g),
        ([, before = ""]) => before.trim(),
      );
      expect(more).toEqual([]);

      const app = new JSDOM(
        `<body class="theme-default newsletters-list"><i class="theme-container"></i>
        <main class="p-4 letters-large"><b class="theme-forest"></b><u class="my-text"></u></main></body>`,
      ).window.document;
      const page = selectors.split(",\n").filter((selector) => !selector.includes(":host"));
      const changed = page.flatMap((selector) => Array.from(app.querySelectorAll(selector)));
      expect(changed.map(({ localName }) => localName).sort()).toEqual(["b", "main"]);
    },
  );
});

describe("an app with a scale of its own in place of Tailwind's", () => {
  it("still compiles, and its sizes follow the reader's", async () => {
    const own = "@theme { --text-*: initial; --text-sm: 13px; }";
    const { build } = await compile([tailwind, theme, own].join("\n"), {
      base: src,
      onDependency: () => {},
    });
    const css = build(["text-sm", "text-9xl"]).replace(/\s+/g, "");
    expect(css).toContain("--text-sm:max(0.75rem,calc(13px*var(--glowyx-type-scale,1)");
    expect(css).not.toContain(".text-9xl");
  });
});

describe("the corner steps", () => {
  it("are multiples of --radius, so that 0 makes every corner square", () => {
    const css = readFileSync(join(src, "styles", "theme-only.css"), "utf8");
    expect(parseCorners(css)).toEqual({
      "radius-sm": "calc(var(--radius) * 0.75)",
      "radius-md": "calc(var(--radius) * 0.875)",
      "radius-lg": "var(--radius)",
      "radius-xl": "calc(var(--radius) * 1.25)",
    });
  });
});

// A `dark:` class in ours would follow whatever the app's variant follows, not the tokens.
describe("our own classes", () => {
  it("leave every dark value to the tokens", () => {
    const using = readdirSync(src, { recursive: true, encoding: "utf8" })
      .map((name) => name.replaceAll("\\", "/"))
      .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
      .filter((name) => /[\s"'`:]dark:[\w[(-]/.test(readFileSync(join(src, name), "utf8")));
    expect(using).toEqual([]);
  });
});
