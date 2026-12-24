import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type TextStyle,
  type TypeScaleName,
  type TypeScaleOptions,
  textStyles,
  typeScale,
  typeScaleCss,
  typeScales,
} from "./type-scale.js";

const names: TypeScaleName[] = ["compact", "standard", "reading", "editorial", "showcase"];
// jsdom replaces the global URL, which node:fs rejects, so read by directory path.
const sheet = readFileSync(join(import.meta.dirname, "..", "styles", "type-scale.css"), "utf8");

/** What a size comes to in px, in a container of `width` px, when 1rem is `root` px. */
function measure(size: string, width: number, root = 16): number {
  const parts = /^clamp\((.+)rem, .+rem \+ (.+)cqi - (.+)px, (.+)rem\)$/.exec(size);
  if (!parts) return Number.parseFloat(size) * root;
  const [min = 0, cqi = 0, px = 0, max = 0] = parts.slice(1).map(Number);
  return Math.min(max * root, Math.max(min * root, min * root + (cqi * width) / 100 - px));
}

/** The values between a selector's brackets, without the space around them. */
function values(css: string, selector: string): string[] {
  const from = css.indexOf(`${selector} {`);
  if (from < 0) throw new Error(`no rule for ${selector}`);
  const block = css.slice(css.indexOf("{", from) + 1, css.indexOf("}", from));
  return block.split(";").flatMap((line) => line.replace(/\s+/g, " ").trim() || []);
}

afterEach(() => vi.unstubAllEnvs());

describe("the ready scales", () => {
  it("have body text of 14, 16 and 18px, and nothing under 12px", () => {
    expect(typeScales.compact.body.size).toBe("0.875rem");
    expect(typeScales.standard.body.size).toBe("1rem");
    expect(typeScales.reading.body.max).toBe(18 / 16);
    for (const name of names) {
      const { code, ...scale } = typeScales[name];
      for (const [style, { min }] of Object.entries(scale)) {
        expect(min * 16, `${style} in ${name}`).toBeGreaterThanOrEqual(12);
      }
      expect(scale["body-sm"].min * 16, name).toBeGreaterThanOrEqual(13);
      expect(code.size, name).toBe("0.875em");
    }
  });

  it("standard has the steps that interfaces are used to", () => {
    const sizes = Object.values(typeScales.standard).map(({ max }) => max * 16);
    expect(sizes).toEqual([60, 48, 36, 30, 24, 20, 18, 20, 18, 16, 14, 14, 12, 12, 14]);
  });

  it("never let a larger style be smaller than the next, at any width", () => {
    const order: TextStyle[] = textStyles.slice(0, 7);
    for (const name of names) {
      const scale = typeScales[name];
      for (const width of [320, 500, 800, 1280]) {
        const sizes = order.map((style) => measure(scale[style].size, width));
        expect(sizes, `${name} at ${width}px`).toEqual([...sizes].sort((a, b) => b - a));
        expect(new Set(sizes).size, `${name} at ${width}px`).toBe(sizes.length);
      }
    }
  });

  it.each(names)("%s: no largest size is over 2.5 times its smallest", (name) => {
    for (const [style, { min, max }] of Object.entries(typeScales[name])) {
      expect(max / min, style).toBeLessThanOrEqual(2.5);
    }
  });

  it.each(names)(
    "%s: every size doubles with the browser's text, in a narrow window and a wide one",
    (name) => {
      for (const [style, { size, min, max }] of Object.entries(typeScales[name])) {
        // A part of the text around it, whose size doubles.
        if (style === "code") continue;
        for (const width of [320, 1280]) {
          const normal = measure(size, width);
          expect(measure(size, width, 32) / normal, `${style} at ${width}px`).toBeCloseTo(2, 5);
        }
        expect(measure(size, 320), style).toBeCloseTo(min * 16, 5);
        expect(measure(size, 800), style).toBeCloseTo(max * 16, 5);
      }
    },
  );
});

describe("type-scale.css", () => {
  it.each(names)("holds what typeScaleCss writes for %s", (name) => {
    const selector = `.type-${name}`;
    const written = values(typeScaleCss(typeScales[name], selector), selector);
    expect(written).toHaveLength(60);
    expect(values(sheet, selector)).toEqual(written);
  });

  it("starts the page, and a shadow root, with the standard scale", () => {
    expect(sheet).toMatch(/:host,\s+:root,\s+\.type-standard \{/);
  });

  it("takes another scale from a class on the element that holds a shadow root", () => {
    for (const name of names.filter((name) => name !== "standard")) {
      expect(sheet).toMatch(new RegExp(`:host\\(\\.type-${name}\\),\\s+\\.type-${name} \\{`));
    }
  });

  it("gives every language it names more room, and joined letters no spacing", () => {
    const rules = [...sheet.matchAll(/((?:\[lang\|="\w+"\],?\s*)+)\{([^}]+)\}/g)];
    const found = new Map(
      rules.flatMap(([, selectors = "", body = ""]) =>
        [...selectors.matchAll(/"(\w+)"/g)].map(([, lang]) => [lang, body] as const),
      ),
    );
    for (const [lang, body] of found) {
      expect(body, lang).toMatch(/--glowyx-text-leading-extra: 0\.\d+;/);
    }
    for (const lang of ["ar", "fa", "ur", "hi", "bn"]) {
      expect(found.get(lang), lang).toContain("--glowyx-text-tracking: 0;");
    }
  });
});

describe("a scale of your own", () => {
  it("is built from a base and a ratio, in whole pixels", () => {
    const scale = typeScale({ base: 17, ratio: 1.2 });
    expect(scale.body).toMatchObject({ min: 17 / 16, max: 17 / 16, size: "1.0625rem" });
    expect(scale["title-md"].max * 16).toBe(20);
    expect(scale["display-lg"].max * 16).toBe(51);
    // 1.13, 0.65 of the way from 1 to 1.2, to the power of 6.
    expect(scale["display-lg"].min * 16).toBe(35);
    const { code, ...others } = scale;
    expect(code.size).toBe("0.875em");
    for (const { min, max } of Object.values(others)) {
      expect(min * 16).toBe(Math.round(min * 16));
      expect(max * 16).toBe(Math.round(max * 16));
    }
  });

  it("grows between the widths it is given", () => {
    const { size, min, max } = typeScale({ base: 16, ratio: 1.3, from: 400, to: 1000 })[
      "display-lg"
    ];
    expect(measure(size, 400)).toBeCloseTo(min * 16, 5);
    expect(measure(size, 450)).toBeGreaterThan(min * 16);
    expect(measure(size, 1000, 32)).toBeCloseTo(max * 32, 5);
  });

  it("keeps its smallest sizes large enough by itself when no smaller ratio is given", () => {
    for (const ratio of [1.5, 1.618, 2]) {
      for (const [style, { min, max }] of Object.entries(typeScale({ base: 16, ratio }))) {
        expect(max / min, `${style} at ${ratio}`).toBeLessThanOrEqual(2.5);
      }
    }
  });

  const wrong: [string, TypeScaleOptions, RegExp][] = [
    ["a ratio of 0", { base: 16, ratio: 0 }, /ratio is 0/],
    ["a ratio that is no number", { base: 16, ratio: Number.NaN }, /ratio is NaN/],
    ["a base in rem", { base: 1, ratio: 1.2 }, /base is 1, and has to be px/],
    ["sizes that shrink", { base: 16, ratio: 1.2, minBase: 18 }, /minBase \(18\) is larger/],
    ["steps that shrink", { base: 16, ratio: 1.2, minRatio: 1.3 }, /minRatio \(1.3\) is larger/],
    ["widths the wrong way round", { base: 16, ratio: 1.2, from: 1280, to: 320 }, /the smaller/],
  ];
  it.each(wrong)(
    "%s throws in development, and is the standard scale in production",
    (_, options, message) => {
      expect(() => typeScale(options)).toThrow(message);
      vi.stubEnv("NODE_ENV", "production");
      expect(typeScale(options)).toEqual(typeScales.standard);
    },
  );

  it("text that grows too much throws in development, and grows less in production", () => {
    const options = { base: 16, ratio: 1.5, minRatio: 1.1 };
    expect(() => typeScale(options)).toThrow(/display-lg grows from 28px to 182px/);
    vi.stubEnv("NODE_ENV", "production");
    const { min, max } = typeScale(options)["display-lg"];
    expect([min * 16, max * 16]).toEqual([73, 182]);
  });

  it("never makes text to read smaller than 14px, or notes smaller than 12px", () => {
    const scale = typeScale({ base: 11, ratio: 1.2 });
    const sizes = (["lead", "body-lg", "body", "body-sm", "label", "caption"] as const).map(
      (style) => scale[style].min * 16,
    );
    expect(sizes).toEqual([14, 14, 14, 13, 12, 12]);
  });

  it("is CSS for the root, or for any selector", () => {
    const scale = typeScale({ base: 17, ratio: 1.2 });
    expect(typeScaleCss(scale)).toMatch(/^:root \{\n {2}--glowyx-text-display-lg-size: clamp\(/);
    const css = typeScaleCss(scale, ".docs");
    expect(css).toMatch(/^\.docs \{/);
    expect(css).toContain("  --glowyx-text-body-size: 1.0625rem;\n");
    expect(css).toContain("  --glowyx-text-eyebrow-spacing: 0.08em;\n");
  });
});
