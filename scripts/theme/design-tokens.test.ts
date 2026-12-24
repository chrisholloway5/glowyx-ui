import { describe, expect, it } from "vitest";
import { designResolver, designTokens } from "./design-tokens.ts";
import { counted, loadGroups, type Token, type TokenGroup } from "./tokens.ts";

const groups = loadGroups();
const token = (name: string, more: Partial<Token>): Token => ({
  name,
  group: "sample",
  type: "size",
  description: "A sample.",
  ...more,
});
const made = (...tokens: Token[]) => {
  const group: TokenGroup = {
    id: "sample",
    title: "Sample",
    description: "Samples.",
    tokens,
    utilities: {},
  };
  return designTokens([group]).sample as Record<string, { $type: string; $value: unknown }>;
};

describe("the tokens for design tools", () => {
  it("have each variable of the theme, in the form of the published format", () => {
    const core = designTokens(groups).core as Record<string, unknown>;
    const names = counted(groups.filter(({ id }) => id === "core")).map(({ name }) => name);
    expect(Object.keys(core)).toEqual(["$description", ...names]);
    expect(core.primary).toEqual({
      $type: "color",
      $value: { colorSpace: "oklch", components: [0.5, 0.22, 265] },
      $description: expect.stringMatching(/\.$/),
    });
    expect(core.overlay).toMatchObject({
      $value: { colorSpace: "oklch", components: [0.18, 0.02, 265], alpha: 0.22 },
    });
    expect(core.radius).toMatchObject({ $type: "dimension", $value: { value: 1, unit: "rem" } });
    expect(core["popup-shadow"]).toMatchObject({
      $type: "shadow",
      $value: {
        color: { colorSpace: "oklch", components: [0.18, 0.02, 265], alpha: 0.2 },
        offsetX: { value: 0, unit: "px" },
        offsetY: { value: 12, unit: "px" },
        blur: { value: 32, unit: "px" },
        spread: { value: 0, unit: "px" },
      },
    });
  });

  it("have what the dark mode changes in the resolver, and nothing that stays", () => {
    const { modifiers, version } = designResolver(groups) as {
      version: string;
      modifiers: { mode: { contexts: { dark: [{ core: Record<string, unknown> }] } } };
    };
    expect(version).toBe("2025.10");
    const [{ core }] = modifiers.mode.contexts.dark;
    expect(core).toHaveProperty("primary");
    expect(core).toHaveProperty("popup-shadow");
    expect(core).not.toHaveProperty("radius");
  });

  it("work out what is mixed, and leave out what the format can't say", () => {
    const tokens = made(
      token("ink", { type: "color", light: "oklch(0 0 0)", dark: "oklch(1 0 0)" }),
      token("soft", { type: "color", derives: "color-mix(in srgb, var(--ink) 10%, transparent)" }),
      token("zero", { value: "0" }),
      token("fluid", { value: "clamp(1rem, 4vw, 2rem)" }),
      token("step", { type: "size", derives: "1.125rem" }),
      token("body", { type: "size", derives: "var(--step, 1.125rem)" }),
      token("wide", { type: "size", derives: "clamp(1rem, 5cqi, var(--step, 1.125rem))" }),
      token("quick", { type: "time", value: "150ms" }),
      token("out", { type: "ease", value: "cubic-bezier(0, 0, 0.2, 1)" }),
      token("even", { type: "ease", derives: "linear" }),
      token("spring", { type: "ease", derives: "linear(0, 1.1, 1)" }),
      token("strength", { type: "number", value: "0.5" }),
      token("two", { type: "shadow", value: "0 1px 2px #0003, 0 4px 8px 2px oklch(0 0 0 / 0.1)" }),
      token("stroke", { type: "keyword", value: "solid" }),
      token("code", { type: "font", derives: "var(--font-mono, monospace)" }),
      token("own", { type: "ease", derives: "cubic-bezier(var(--x), 0, 0.2, 1)" }),
      token("sans", { type: "font", value: '"Inter", sans-serif' }),
      token("line", { type: "number", derives: "calc(1.25 / 0.875)" }),
      token("page", { type: "font", derives: "inherit" }),
      token("words", { type: "color", derives: "currentColor" }),
      token("turned", { type: "color", derives: "oklch(from var(--ink) l c 90)" }),
      token("inner", { type: "shadow", derives: "0 1px 2px currentColor" }),
    );
    expect(Object.keys(tokens)).toEqual([
      ...["$description", "ink", "soft", "zero", "step", "body", "quick", "out", "even"],
      ...["strength", "two", "sans", "line"],
    ]);
    expect(tokens.sans).toMatchObject({ $type: "fontFamily", $value: ["Inter", "sans-serif"] });
    expect(tokens.soft?.$value).toMatchObject({ components: [0, 0, 0], alpha: 0.1 });
    expect(tokens.zero?.$value).toEqual({ value: 0, unit: "px" });
    expect(tokens.body?.$value).toEqual({ value: 1.125, unit: "rem" });
    expect(tokens.quick).toMatchObject({ $type: "duration", $value: { value: 150, unit: "ms" } });
    expect(tokens.out).toMatchObject({ $type: "cubicBezier", $value: [0, 0, 0.2, 1] });
    expect(tokens.even).toMatchObject({ $type: "cubicBezier", $value: [0, 0, 1, 1] });
    expect(tokens.strength?.$value).toBe(0.5);
    expect(tokens.line?.$value).toBe(1.4286);
    expect(tokens.two?.$value).toHaveLength(2);
  });
});
