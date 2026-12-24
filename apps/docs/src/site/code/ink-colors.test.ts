import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Color, interpolate, parse, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..", "..", "..", "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const css = read("packages/ui/src/styles/tokens.css");
const rules = read("apps/docs/src/app/styles/page.css");

/** The `--name: value;` declarations inside the first `selector { … }` block of tokens.css. */
function declarations(selector: RegExp): Record<string, string> {
  const block = selector.exec(css)?.[1];
  if (!block) throw new Error(`No ${selector} block in tokens.css`);
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value?.trim(),
    ]),
  );
}

const modes = {
  light: declarations(/:root\s*\{([^}]*)\}/),
  dark: declarations(/\.dark\s*\{([^}]*)\}/),
};

function token(name: string, tokens: Record<string, string>): Color {
  const colour = parse(tokens[name] ?? "");
  if (!colour) throw new Error(`--${name} is not a colour in tokens.css`);
  return colour;
}

/** Resolves the two forms page.css uses: `var(--a)` and `color-mix(in oklab, var(--a) N%, var(--b))`. */
function resolve(value: string, tokens: Record<string, string>): Color {
  const single = /^var\(--([\w-]+)\)$/.exec(value);
  if (single?.[1]) return token(single[1], tokens);
  const mix = /^color-mix\(in oklab, var\(--([\w-]+)\) (\d+)%, var\(--([\w-]+)\)\)$/.exec(value);
  if (mix?.[1] && mix[2] && mix[3]) {
    return interpolate(
      [token(mix[1], tokens), token(mix[3], tokens)],
      "oklab",
    )(1 - Number(mix[2]) / 100);
  }
  throw new Error(`page.css uses a form this test cannot resolve: ${value}`);
}

/** The colour of each ink; that of plain text stands on the box itself. */
const colors = Object.fromEntries(
  [...rules.matchAll(/((?:\.code(?: \.\w)?,?\s+)+)\{\s*color: ([^;]+);/g)].flatMap(
    ([, selectors = "", color = ""]) =>
      selectors.split(",").map((each) => [each.trim().split(" .")[1] ?? "f", color]),
  ),
);

describe("the colours of code", () => {
  it("cover every ink", () => {
    expect(Object.keys(colors).sort()).toEqual(["c", "f", "k", "m", "p", "s"]);
  });

  for (const [mode, tokens] of Object.entries(modes)) {
    it(`keep 4.5:1 against the ground of a code box in ${mode} mode`, () => {
      for (const [ink, value] of Object.entries(colors)) {
        const ratio = wcagContrast(resolve(value, tokens), token("muted", tokens));
        expect(ratio, `${ink} (${value})`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
