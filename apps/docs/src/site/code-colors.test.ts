import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Color, interpolate, parse, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { codeColors } from "./code-colors";

const css = readFileSync(
  join(
    import.meta.dirname,
    "..",
    "..",
    "..",
    "..",
    "packages",
    "ui",
    "src",
    "styles",
    "tokens.css",
  ),
  "utf8",
);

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

/** Resolves the two forms code-colors.ts uses: `var(--a)` and `color-mix(in oklab, var(--a) N%, var(--b))`. */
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
  throw new Error(`code-colors.ts uses a form this test cannot resolve: ${value}`);
}

describe("code colours", () => {
  for (const [mode, tokens] of Object.entries(modes)) {
    it(`keep 4.5:1 against the code block background in ${mode} mode`, () => {
      const background = resolve(codeColors.background, tokens);
      for (const [name, value] of Object.entries(codeColors)) {
        if (name === "background") continue;
        const ratio = wcagContrast(resolve(value, tokens), background);
        expect(ratio, `${name} (${value})`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
