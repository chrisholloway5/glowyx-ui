import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { cn } from "cn";
import { clampRgb, formatCss, interpolate, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { defaultThemeCss } from "../../test/themes.js";
import { type TextLook, textClasses, textLines } from "./type-classes.js";
import { textStyles, typeScales } from "./type-scale.js";

const lib = import.meta.dirname;
const styles = join(lib, "..", "styles");

/** Every class that the props can ask for. */
const looks: TextLook[] = [
  ...textStyles.map((size) => ({ size })),
  ...(["normal", "medium", "semibold", "bold"] as const).map((weight) => ({ weight })),
  ...(["default", "muted", "primary", "success", "warning", "error", "inherit"] as const).map(
    (tone) => ({ tone }),
  ),
  ...(["start", "center", "end"] as const).map((align) => ({ align })),
  ...(["wrap", "balance", "pretty", "nowrap"] as const).map((wrap) => ({ wrap })),
  ...(["normal", "tabular", "oldstyle"] as const).map((numbers) => ({ numbers })),
  { trim: true },
  ...[1, 2, 3, 4, 5, 6, 7].map((lines) => ({ lines })),
];

describe("textClasses", () => {
  it("is empty when nothing is asked for, so that a text keeps the look around it", () => {
    expect(textClasses({})).toBe("");
    expect(textClasses({ size: undefined, tone: undefined, trim: false })).toBe("");
  });

  it("falls back to exactly the standard scale", () => {
    const steps = new Set<string>();
    for (const size of textStyles) {
      // The largest size can be a theme's own step, which is the standard one when there is none.
      const classes = textClasses({ size })
        .replaceAll("_", " ")
        .replace(/var\(--glowyx-size-(\w+),([\d.]+rem)\)/, (_, step, length) => {
          steps.add(`${step} ${length}`);
          return length;
        });
      const { size: length, line, spacing, weight } = typeScales.standard[size];
      const values = { size: length.replaceAll(", ", ","), line, spacing, weight };
      for (const [part, value] of Object.entries(values)) {
        expect(classes).toContain(`var(--glowyx-text-${size}-${part},${value})`);
      }
    }
    // Two styles that share a step agree on what it is.
    const names = [...steps].map((step) => step.split(" ")[0]);
    expect(new Set(names).size).toBe(names.length);
  });

  it("lets a theme's weight for headings go before the scale's, and leaves the rest alone", () => {
    for (const size of textStyles) {
      const heading = /^(display|title)/.test(size);
      expect(textClasses({ size }).includes("var(--glowyx-heading-weight,"), size).toBe(heading);
    }
  });

  it("puts a weight that is asked for in place of the style's own", () => {
    const classes = textClasses({ size: "title-lg", weight: "bold" });
    expect(classes).toContain("font-bold");
    expect(classes).not.toContain("title-lg-weight");
  });

  it("lets a caller's class replace what it means, and nothing else", () => {
    const own = textClasses({ size: "body", tone: "warning", align: "start", lines: 3 });
    const larger = cn(own, "text-lg");
    expect(larger).not.toContain("body-size");
    expect(larger).toContain("--color-warning");
    expect(larger).toContain("text-start");
    const red = cn(own, "text-red-600");
    expect(red).toContain("body-size");
    expect(red).not.toContain("--color-warning");
    expect(cn(own, "font-light")).not.toContain("body-weight");
    expect(cn(own, "tracking-wide leading-5")).not.toMatch(/body-(line|spacing)/);
    expect(cn(own, "line-clamp-none")).not.toContain("line-clamp-3");
    expect(cn(textClasses({ lines: 9 }), "line-clamp-2")).toBe("line-clamp-2");
  });

  it("cuts after any whole number of lines, and not at all for what is none", () => {
    expect(textClasses({ lines: 1 })).toBe("line-clamp-1");
    expect(textClasses({ lines: 6 })).toBe("line-clamp-6");
    expect(textLines(6)).toBeUndefined();
    expect(textClasses({ lines: 9 })).toBe("line-clamp-(--glowyx-text-lines)");
    expect(textLines(9.5)).toEqual({ "--glowyx-text-lines": 9 });
    for (const none of [0, -2, Number.NaN, Number.POSITIVE_INFINITY, undefined]) {
      expect(textClasses({ lines: none }), String(none)).toBe("");
      expect(textLines(none), String(none)).toBeUndefined();
    }
  });

  it("has only classes that Tailwind finds in the source and knows", async () => {
    const theme = readFileSync(join(styles, "theme-only.css"), "utf8").replace(
      /@(import|source).*/g,
      "",
    );
    const { build } = await compile(
      `@import "tailwindcss/theme.css";@tailwind utilities;${theme}`,
      {
        base: styles,
        onDependency: () => {},
      },
    );
    const scanner = new Scanner({});
    const found = scanner.scanFiles([
      { content: readFileSync(join(lib, "type-classes.ts"), "utf8"), extension: "ts" },
    ]);
    // Each once: the build keeps the rules it has made.
    for (const name of new Set(looks.flatMap((look) => textClasses(look).split(" ")))) {
      expect(found).toContain(name);
      const before = build([]);
      expect(build([name]), `${name} makes a rule`).not.toBe(before);
    }
  });
});

describe("the tones", () => {
  const css = defaultThemeCss;
  const tokens = (selector: string) => {
    const from = css.indexOf(`${selector} {`);
    const block = css.slice(from, css.indexOf("}", from));
    return Object.fromEntries(
      [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
    ) as Record<string, string>;
  };
  const modes = { light: tokens("  :root"), dark: tokens("  .dark") };

  it.each(["default", "muted", "primary", "success", "warning", "error"] as const)(
    "%s keeps 4.5:1 on every surface, light and dark",
    (tone) => {
      const name = textClasses({ tone });
      const mix = /--color-([\w-]+)\)_(\d+)%,--theme\(--color-([\w-]+)\)/.exec(name);
      for (const [mode, token] of Object.entries(modes)) {
        const of = (part: string | undefined) => token[part ?? ""] ?? "";
        // A mix is clipped to what a screen shows before it is compared.
        const colour = mix
          ? formatCss(interpolate([of(mix[3]), of(mix[1])], "oklab")(Number(mix[2]) / 100))
          : of(name.replace("text-", ""));
        for (const surface of ["background", "card", "muted", "popover"]) {
          const ratio = wcagContrast(clampRgb(colour) ?? "", of(surface));
          expect(ratio, `${tone} on ${surface} in ${mode} mode`).toBeGreaterThanOrEqual(4.5);
        }
      }
    },
  );
});
