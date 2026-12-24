import { readFileSync } from "node:fs";
import { join } from "node:path";
import { clampRgb, interpolate, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { cobalt, coral, deepen, pickColors, sun } from "./glow.js";

// jsdom replaces the global URL, which node:fs rejects, so read by directory path.
const css = readFileSync(join(import.meta.dirname, "../styles/tokens.css"), "utf8");

/** The `--name: value;` declarations inside the first `selector { … }` block of tokens.css. */
function declarations(selector: ":root" | ".dark"): Record<string, string> {
  const block = new RegExp(`${selector.replace(".", "\\.")}\\s*\\{([^}]*)\\}`).exec(css)?.[1];
  if (!block) throw new Error(`No ${selector} block in tokens.css`);
  return Object.fromEntries(
    Array.from(block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g), ([, name, value]) => [name, value]),
  );
}

const modes = { light: declarations(":root"), dark: declarations(".dark") };

/** The colour that `var(--name, fallback)` gives, in a mode with our tokens. */
function resolve(light: string, tokens: Record<string, string>): string {
  const value = tokens[/^var\(--([\w-]+),/.exec(light)?.[1] ?? ""];
  if (!value) throw new Error(`${light} names no token`);
  return value;
}

/** What `deepen` writes, worked out as the browser does. */
function deepened(light: string, percent: number, tokens: Record<string, string>) {
  const parts = /^color-mix\(in oklab, (var\(.+\)\)) ([\d.]+)%, (var\(.+\)\))\)$/.exec(
    deepen(light, percent),
  );
  if (!parts) throw new Error(`${deepen(light, percent)} is no mix of two colours`);
  const [, first = "", share, second = ""] = parts;
  const mix = interpolate([resolve(first, tokens), resolve(second, tokens)], "oklab");
  return clampRgb(mix(1 - Number(share) / 100));
}

describe("the lights", () => {
  it.each([
    ["glow-1", cobalt],
    ["glow-2", coral],
    ["glow-3", sun],
  ])("is --%s, with light mode's value for a theme without it", (token, light) => {
    expect(light).toBe(`var(--${token}, ${modes.light[token]})`);
  });
});

describe("deepen", () => {
  it("mixes some of the text colour into a light", () => {
    expect(deepen(cobalt, 90)).toBe(
      "color-mix(in oklab, var(--glow-1, oklch(0.58 0.22 265)) 90%, var(--foreground, oklch(0.18 0.02 265)))",
    );
  });

  it.each([
    ["cobalt", cobalt, 90],
    ["coral", coral, 70],
  ])("keeps %s at 4.5:1 on every surface, in light and dark", (name, light, percent) => {
    for (const [mode, tokens] of Object.entries(modes)) {
      for (const surface of ["background", "card", "muted"]) {
        expect(
          wcagContrast(deepened(light, percent, tokens), tokens[surface] ?? ""),
          `${name} at ${percent}% on ${surface} in ${mode} mode`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("pickColors", () => {
  const defaults = ["red", "green", "blue"];

  it("gives the defaults for none, and for an empty array", () => {
    expect(pickColors(undefined, defaults)).toEqual(defaults);
    expect(pickColors([], defaults)).toEqual(defaults);
  });

  it("repeats the last colour when there are too few", () => {
    expect(pickColors(["gold"], defaults)).toEqual(["gold", "gold", "gold"]);
    expect(pickColors(["gold", "teal"], defaults)).toEqual(["gold", "teal", "teal"]);
  });

  it("leaves out the colours it has no place for", () => {
    expect(pickColors(["gold", "teal", "pink", "navy"], defaults)).toEqual([
      "gold",
      "teal",
      "pink",
    ]);
  });

  it("takes a palette that is declared as const", () => {
    const palette = ["gold", "teal", "pink"] as const;
    expect(pickColors(palette, defaults)).toEqual([...palette]);
  });
});
