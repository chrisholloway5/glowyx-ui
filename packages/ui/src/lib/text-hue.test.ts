import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { clampRgb, interpolate, wcagContrast, wcagLuminance } from "culori";
import { describe, expect, it } from "vitest";
import { type Hue, hueClasses, hueFor } from "./text-hue.js";

const hues = Object.keys(hueClasses) as Hue[];

describe("hueFor", () => {
  // Never change these: people know their topics by their colours.
  it.each([
    ["Design", "hue-3"],
    ["Engineering", "hue-7"],
    ["Research", "hue-8"],
    ["Support", "hue-4"],
    ["Ada Lindqvist", "hue-5"],
    ["Tomás Ferreira", "hue-1"],
    ["日本語", "hue-2"],
    ["", "hue-1"],
    ["  ", "hue-1"],
  ])("gives %j its colour, today and in every version", (text, hue) => {
    expect(hueFor(text)).toBe(hue);
  });

  it("takes no notice of case, spaces and how an accent is stored", () => {
    for (const same of ["design", "DESIGN", " Design ", "Design\n"]) {
      expect(hueFor(same)).toBe(hueFor("Design"));
    }
    expect(hueFor("Ada  Lindqvist")).toBe(hueFor("Ada Lindqvist"));
    expect(hueFor("Tomás Ferreira".normalize("NFD"))).toBe(hueFor("Tomás Ferreira"));
  });

  it("uses all eight about equally, also for words that hardly differ", () => {
    const counts = new Map<Hue, number>();
    for (let at = 0; at < 1600; at += 1) {
      const hue = hueFor(`Team ${at}`);
      counts.set(hue, (counts.get(hue) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual(hues);
    expect(Math.min(...counts.values())).toBeGreaterThan(140);
    expect(Math.max(...counts.values())).toBeLessThan(260);
  });
});

const styles = join(import.meta.dirname, "..", "styles");
const themes = join(import.meta.dirname, "..", "themes");
const read = (file: string) => readFileSync(file, "utf8");

/** The variables in the block of `:root` or `.dark`. */
function tokens(css: string, selector: string): Record<string, string> {
  const block = new RegExp(`\\n  ${selector} \\{([^}]*)\\}`).exec(css)?.[1] ?? "";
  return Object.fromEntries(
    Array.from(block.matchAll(/--([\w-]+): ([^;]+);/g), ([, name, value]) => [name, value]),
  );
}

const base = read(join(styles, "tokens.css"));
const files = existsSync(themes) ? readdirSync(themes).filter((name) => name.endsWith(".css")) : [];
const modes = [
  { name: "the default theme", css: base },
  ...files.map((name) => ({ name, css: read(join(themes, name)) })),
].flatMap(({ name, css }) => [
  { name: `${name}, light`, colors: { ...tokens(base, ":root"), ...tokens(css, ":root") } },
  { name: `${name}, dark`, colors: { ...tokens(base, "\\.dark"), ...tokens(css, "\\.dark") } },
]);

/** The colour a hue has with these variables, or the one it falls back to. */
function colorOf(hue: Hue, colors: Record<string, string>): string {
  const match = /var\(--(chart-\d),(oklch\([^)]*\))\)/.exec(hueClasses[hue].dot);
  if (!match?.[1] || !match[2]) throw new Error(`${hue} sets no --glowyx-hue`);
  return colors[match[1]] ?? match[2].replaceAll("_", " ");
}

describe("hueClasses", () => {
  it("gives each hue a colour of its own", () => {
    expect(hues).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((place) => `hue-${place}`));
    hues.forEach((hue, at) => {
      for (const classes of Object.values(hueClasses[hue])) {
        expect(classes).toContain(`var(--chart-${at + 1},`);
        // The line that is left of it in forced colours.
        expect(classes.split(" ")).toContain("border");
      }
    });
  });

  // An app may hold bare HSL channels in --chart-1 and wrap them in --color-chart-1: read raw, they are
  // no colour, and every fill would vanish.
  it("asks the theme for its colours before the tokens behind it", () => {
    hues.forEach((hue, at) => {
      expect(hueClasses[hue].dot).toContain(
        `[--glowyx-hue:--theme(--color-chart-${at + 1},var(--chart-${at + 1},`,
      );
    });
  });

  it.each(modes)("text keeps 4.5:1 in $name", ({ colors }) => {
    const mix = /_calc\((\d+)%_\+_(\d+)%_\*_var\(--glow-dark,0\)\)/.exec(hueClasses["hue-1"].soft);
    const share = (Number(mix?.[1]) + Number(mix?.[2]) * Number(colors["glow-dark"])) / 100;
    // The one number that decides between black and white.
    const limits = [...hueClasses["hue-1"].solid.matchAll(/\((\d\.\d+)_-_y\)/g)].map(([, y]) => y);
    expect(new Set(limits).size).toBe(1);
    const card = colors.card ?? "";
    const text = colors["card-foreground"] ?? "";
    expect(wcagContrast(text, card), "outline").toBeGreaterThanOrEqual(4.5);
    for (const hue of hues) {
      const color = colorOf(hue, colors);
      const tint = interpolate([card, color], "oklab")(share);
      expect(wcagContrast(text, tint), `${hue}, soft`).toBeGreaterThanOrEqual(4.5);
      const shown = clampRgb(color) ?? color;
      const on = wcagLuminance(color) < Number(limits[0]) ? "white" : "black";
      expect(wcagContrast(on, shown), `${hue}, solid`).toBeGreaterThanOrEqual(4.5);
      expect(wcagContrast(shown, card), `${hue}, dot`).toBeGreaterThanOrEqual(3);
    }
  });
});
