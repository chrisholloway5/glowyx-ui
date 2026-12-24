import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { compile } from "tailwindcss";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parseCorners } from "../registry/lib.ts";
import { loadGroups } from "./tokens.ts";
import { themeCss } from "./write-css.ts";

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

describe("an app's own text sizes", () => {
  const ours = themeCss(loadGroups()).replace(/@(?:import|source)[^;]+;/g, "");
  const theirs = readFileSync(join(repo, "node_modules", "tailwindcss", "index.css"), "utf8");

  /** The rule that works the sizes out anew, in an app with these lines in its `@theme`. */
  async function anew(lines: string): Promise<string> {
    const { build } = await compile(`@import "tailwindcss"; @import "ours"; @theme { ${lines} }`, {
      loadStylesheet: async (id, base) => ({
        base,
        path: id,
        content: id === "ours" ? ours : theirs,
      }),
    });
    const rule = /([^{}]*)\{([^{}]*--text-xs: max\([^{}]*)\}/.exec(build(["text-xs"]));
    return (rule?.[0] ?? "").replace(/\s+/g, " ");
  }

  it("may all be missing", async () => {
    expect(await anew("--text-*: initial; --text-body: 1rem;")).toContain("--text-9xl: calc(8rem");
  });

  it("stay as small as they are where a text gets no larger", async () => {
    const rule = await anew("--text-xs: 0.6875rem; --text-sm: 13px;");
    expect(rule).toContain("--text-xs: max(min(0.75rem, 0.6875rem), calc(0.6875rem *");
    expect(rule).toContain("--text-sm: max(min(0.75rem, 13px), calc(13px *");
  });

  // Tailwind lets an app give its sizes in plain CSS too, as `:root { --text-sm: 0.8rem }`, and classes such
  // as `theme-container` are common. A rule of ours for such a class would take the app's sizes back.
  it("hold in a part whose class only looks like one of ours", async () => {
    const [selectors = ""] = (await anew("")).split("{");
    const app = new JSDOM(
      `<body class="theme-default newsletters-list"><i class="theme-container"></i>
      <main class="p-4 letters-large"><b class="theme-forest"></b><u class="my-text"></u></main></body>`,
    ).window.document;
    const page = selectors.replace(/:host\((?:[^()]|\([^()]*\))*\)[^,]*,/g, "");
    const changed = Array.from(app.querySelectorAll(page), ({ localName }) => localName);
    expect(changed.sort()).toEqual(["b", "main"]);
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
