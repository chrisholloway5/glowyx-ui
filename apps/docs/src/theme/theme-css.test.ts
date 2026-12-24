import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compile } from "@tailwindcss/node";
import { describe, expect, it } from "vitest";
import { makerFonts } from "../generated/maker-fonts";
import { ownTheme } from "../generated/theme-starts";
import { oklchCss, readOklch } from "./color.ts";
import { makeTheme, valuesOf } from "./make-theme.ts";
import { defaultSettings, fromQuery } from "./settings.ts";
import { themeCss } from "./theme-css.ts";

const repo = join(import.meta.dirname, "..", "..", "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");
const lemon = { from: "theme", brand: "#e6ff00", radius: 0.5, font: "font-onest" };
const fontOf = (id: string) => makerFonts.find((font) => font.id === id);
const font = fontOf(lemon.font);

/** The value a custom property ends up with: the last one written for the selector. */
function winner(css: string, selector: string, name: string): string | undefined {
  let value: string | undefined;
  // Tailwind wraps a color-mix() in an @supports inside the rule.
  const plain = css.replace(/@supports[^{]*\{[^{}]*\}/g, "");
  for (const [, rule, body = ""] of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = (rule ?? "").replace(/\/\*[\s\S]*?\*\//g, "").split(/[;,]/);
    if (!selectors.some((one) => one.trim() === selector)) continue;
    value = new RegExp(`--${name}:\\s*([^;]+)`).exec(body)?.[1]?.trim() ?? value;
  }
  return value;
}

async function build(css: string, classes: string[]): Promise<string> {
  const base = join(repo, "packages", "ui", "src", "styles");
  const compiler = await compile(css, { base, onDependency: () => {} });
  return compiler.build(classes);
}

function expectLemon(css: string) {
  const theme = makeTheme(lemon.brand);
  for (const [name, value] of Object.entries(ownTheme.light)) {
    if (!readOklch(value)) continue;
    expect(winner(css, ":root", name), name).toBe(oklchCss(theme.light[name] ?? [0, 0, 0]));
    expect(winner(css, ".dark", name), name).toBe(oklchCss(theme.dark[name] ?? [0, 0, 0]));
  }
  expect(winner(css, ":root", "radius")).toBe("0.5rem");
  expect(css).toMatch(/body \{\s*font-family: "Onest Variable"/);
}

describe("the CSS that people copy", () => {
  it("takes over at the end of a stylesheet that imports the package's theme", async () => {
    const paste = themeCss(lemon, "package", { font });
    const css = await build(`@import "tailwindcss";\n@import "./theme.css";\n${paste}`, [
      "bg-primary",
    ]);
    expectLemon(css);
    expect(css).toMatch(/\.bg-primary \{\s*background-color: var\(--primary\)/);
  });

  it("takes over in a project that copies the source, and adds the names it lacks", async () => {
    const own = read("scripts/registry/fixture/src/index.css");
    const classes = ["bg-success", "text-warning-foreground", "bg-glow-3", "rounded-xl"];
    const css = await build(`${own}\n${themeCss(lemon, "copy", { font })}`, classes);
    expectLemon(css);
    expect(css).toMatch(/\.bg-success \{\s*background-color: var\(--success\)/);
    expect(css).toMatch(/\.text-warning-foreground \{\s*color: var\(--warning-foreground\)/);
    expect(css).toMatch(/\.bg-glow-3 \{/);
    expect(css).toMatch(/\.rounded-xl \{\s*border-radius: calc\(var\(--radius\) \* 1\.25\)/);
  });

  it("needs nothing from Tailwind on the package's route", () => {
    expect(themeCss(lemon, "package", { font })).not.toMatch(/@(theme|apply|import|source|layer)/);
  });

  it("holds every value of ours, and each corner and colour that a shadcn project lacks", () => {
    const css = themeCss(defaultSettings, "copy");
    for (const [name, value] of Object.entries(ownTheme.light)) {
      if (!readOklch(value)) expect(winner(css, ":root", name), name).toBe(value);
    }
    for (const [name, value] of Object.entries(ownTheme.dark)) {
      if (!readOklch(value)) expect(winner(css, ".dark", name), name).toBe(value);
    }
    const names = read("packages/ui/src/styles/theme-only.css");
    for (const [line] of names.matchAll(/--radius-\w+: [^;]+;/g)) expect(css).toContain(line);
    for (const mode of [":root", ".dark"]) {
      expect(winner(css, mode, "sidebar-primary")).toBe("var(--primary)");
    }
    expect(css).toMatch(/\.dark \{[^}]*color-scheme: dark;\n\}/);
    expect(css).toMatch(/@layer theme \{\s*:root \{\s*color-scheme: light;/);
  });

  it("links back to the same theme", () => {
    const link = /https:\S+/.exec(themeCss(lemon, "package"))?.[0] ?? "";
    expect(fromQuery(new URL(link).search, new Set([lemon.font]))).toEqual(lemon);
  });

  it("sets headings and code of a pairing in their own fonts", () => {
    const css = themeCss(defaultSettings, "package", { font: fontOf("font-pairing-bookish") });
    expect(css).toContain('body {\n  font-family: "Source Sans 3 Variable"');
    expect(css).toContain(':is(h1, h2, h3, h4, h5, h6) {\n  font-family: "Fraunces Variable"');
    expect(css).toContain(':is(code, kbd, pre, samp) {\n  font-family: "Source Code Pro Variable"');
    expect(css).toMatch(/:root \{[^}]*--font-mono: "Source Code Pro Variable"/);
  });

  it("holds the whole theme that it starts from", () => {
    const start = valuesOf({ ...defaultSettings, brand: "#be185d" });
    const css = themeCss({ ...defaultSettings, brand: "#166534" }, "package", { start });
    expect(winner(css, ":root", "background")).toBe(start.light.background);
    expect(winner(css, ".dark", "background")).toBe(start.dark.background);
    expect(winner(css, ":root", "primary")).not.toBe(start.light.primary);
  });
});
