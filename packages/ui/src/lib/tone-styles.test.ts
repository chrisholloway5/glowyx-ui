import { readFileSync } from "node:fs";
import { join } from "node:path";
import { clampRgb, interpolate, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { defaultThemeCss } from "../../test/themes.js";
import { statusChip, statusClasses, statusIcons } from "./status-styles.js";
import {
  quietButtonsOnSolid,
  type Tone,
  type ToneVariant,
  toneChip,
  toneChipOnSolid,
  toneRing,
  toneSurfaces,
} from "./tone-styles.js";

const tones = ["default", "brand", "info", "success", "warning", "error"] as const;
const variants = ["soft", "outline", "solid", "plain"] as const;
const pairs = variants.flatMap((variant) => tones.map((tone) => [variant, tone] as const));

const read = (...path: string[]) => readFileSync(join(import.meta.dirname, ...path), "utf8");

function tokens(selector: string): Record<string, string> {
  const block = new RegExp(`\\n  ${selector} \\{([^}]*)\\}`).exec(defaultThemeCss)?.[1] ?? "";
  return Object.fromEntries(
    Array.from(block.matchAll(/--([\w-]+): ([^;]+);/g), ([, name, value]) => [name, value]),
  );
}
const modes = [
  { mode: "light", dark: 0, colors: tokens(":root") },
  { mode: "dark", dark: 1, colors: tokens("\\.dark") },
];
type Mode = (typeof modes)[number];

/** `top` at `alpha` over `under`, blended in sRGB as the browser blends it. */
const over = (top: string, alpha: number, under: string) =>
  interpolate([clampRgb(under) ?? under, clampRgb(top) ?? top], "rgb")(alpha);

/** What a class such as `bg-info`, `border-info/35` or a mix of two theme colours paints. */
function painted(classes: string, utility: "bg" | "text" | "border" | "tone", at: Mode) {
  const { dark, colors } = at;
  const color = (name = "") => {
    const value = colors[name];
    if (!value) throw new Error(`tokens.css has no --${name}`);
    return value;
  };
  const start = utility === "tone" ? "[--glowyx-tone:" : `${utility}-`;
  for (const name of classes.split(" ").filter((each) => each.startsWith(start))) {
    const value = name.slice(start.length).replace(/^\[|\]$/g, "");
    const mix =
      /^color-mix\(in_oklab,--theme\(--color-([\w-]+)\)_calc\((\d+)%_([+-])_(\d+)%_\*_var\(--glow-dark,0\)\),--theme\(--color-([\w-]+)\)\)$/.exec(
        value,
      );
    if (mix) {
      const [, top, base, sign, more, under] = mix;
      const share = Number(base) + (sign === "+" ? 1 : -1) * Number(more) * dark;
      return interpolate([color(under), color(top)], "oklab")(share / 100);
    }
    const plain = /^(?:--theme\(--color-)?([\w-]+?)\)?$/.exec(value)?.[1];
    if (plain && colors[plain]) return color(plain);
  }
  throw new Error(`no ${utility} colour in ${classes}`);
}

const surfaceOf = (variant: ToneVariant, tone: Tone, at: Mode) =>
  variant === "plain"
    ? (at.colors.background ?? "")
    : painted(toneSurfaces[variant][tone], "bg", at);

describe("the surfaces", () => {
  it.each(pairs)("%s %s is spelled out, once", (variant, tone) => {
    const classes = toneSurfaces[variant][tone];
    expect(classes).toMatch(/(^| )border/);
    expect(classes).toMatch(/(^| )text-/);
    const others = pairs.filter(([v, t]) => toneSurfaces[v][t] === classes);
    expect(others).toEqual([[variant, tone]]);
    // Tailwind finds a class only where it stands whole in the source.
    expect(read("tone-styles.ts")).toContain(`"${classes}"`);
  });

  it.each(pairs)("text on %s %s keeps 4.5:1 in both modes", (variant, tone) => {
    for (const at of modes) {
      const surface = surfaceOf(variant, tone, at);
      const text = painted(toneSurfaces[variant][tone], "text", at);
      expect(wcagContrast(text, surface), at.mode).toBeGreaterThanOrEqual(4.5);
      // Quieter text, such as an AlertDescription, is `muted-foreground` but on a solid surface.
      if (variant === "solid") continue;
      const quiet = wcagContrast(at.colors["muted-foreground"] ?? "", surface);
      expect(quiet, `quiet, ${at.mode}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(tones)("a line that tells the tone %s keeps 3:1 in both modes", (tone) => {
    for (const at of modes) {
      for (const [what, line] of [
        ["outline", painted(toneSurfaces.outline[tone], "border", at)],
        ["plain", painted(toneSurfaces.plain[tone], "border", at)],
        ["ring", painted(toneRing[tone], "tone", at)],
      ] as const) {
        for (const under of ["background", "card"]) {
          const ratio = wcagContrast(line, at.colors[under] ?? "");
          expect(ratio, `${what} on ${under}, ${at.mode}`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("draws a line round every box, which is what forced colours leave of it", () => {
    for (const variant of ["soft", "outline", "solid"] as const) {
      for (const tone of tones) {
        expect(toneSurfaces[variant][tone].split(" "), `${variant} ${tone}`).toContain("border");
      }
    }
  });
});

describe("the chips", () => {
  it("are the status chips, with a brand one beside them", () => {
    const { default: _, brand, ...statuses } = toneChip;
    const { default: __, ...known } = statusClasses;
    expect(statuses).toEqual(known);
    expect(brand).toBe("bg-primary text-primary-foreground");
  });

  it.each(tones)("%s keeps 4.5:1 between its icon and its fill, on a solid surface too", (tone) => {
    for (const at of modes) {
      const onSolid = toneChipOnSolid[tone];
      const swapped = wcagContrast(painted(onSolid, "text", at), painted(onSolid, "bg", at));
      expect(swapped, at.mode).toBeGreaterThanOrEqual(4.5);
      // Its fill is the text colour of the surface it sits on, and its icon the surface's fill.
      const solid = toneSurfaces.solid[tone];
      expect(painted(onSolid, "bg", at)).toEqual(painted(solid, "text", at));
      expect(painted(onSolid, "text", at)).toEqual(painted(solid, "bg", at));
      if (tone === "default") continue;
      const chip = wcagContrast(
        painted(toneChip[tone], "text", at),
        painted(toneChip[tone], "bg", at),
      );
      expect(chip, at.mode).toBeGreaterThanOrEqual(4.5);
    }
  });
});

it("a quiet button on a solid surface keeps its label at 4.5:1 under a pointer, and its line at 3:1", () => {
  const veil = Number(/hover:bg-current\/(\d+)/.exec(quietButtonsOnSolid)?.[1]);
  const line = Number(/border-current\/(\d+)/.exec(quietButtonsOnSolid)?.[1]);
  for (const at of modes) {
    for (const tone of tones) {
      const fill = String(painted(toneSurfaces.solid[tone], "bg", at));
      const text = String(painted(toneSurfaces.solid[tone], "text", at));
      const where = `${tone}, ${at.mode}`;
      const hovered = over(text, veil / 100, fill);
      expect(wcagContrast(text, hovered), where).toBeGreaterThanOrEqual(4.5);
      const edge = over(text, line / 100, fill);
      expect(wcagContrast(edge, fill), where).toBeGreaterThanOrEqual(3);
    }
  }
});

it("the focus ring of a Button in a solid surface shows on it at 3:1", () => {
  const ring = quietButtonsOnSolid.split(" ").filter((name) => name.includes("[--ring:"));
  // A filled Button keeps its own ring and the offset inside it: its label's colour, which is made for
  // its own fill, can be lost on the surface.
  expect(ring).toEqual([
    "[&_.glowyx:is([data-variant=outline],[data-variant=ghost],[data-variant=link])]:[--ring:currentColor]",
  ]);
  for (const at of modes) {
    for (const tone of tones) {
      const fill = String(painted(toneSurfaces.solid[tone], "bg", at));
      const [offset, own] = ["background", "ring"].map((name) =>
        wcagContrast(at.colors[name] ?? "", fill),
      );
      expect(Math.max(offset ?? 0, own ?? 0), `${tone}, ${at.mode}`).toBeGreaterThanOrEqual(3);
    }
  }
});

it("status-styles keeps its names and values, which Alert, Toast and Badge are typed by", () => {
  expect(Object.keys(statusClasses)).toEqual(["default", "info", "success", "warning", "error"]);
  expect(statusClasses.default).toBe("bg-muted text-foreground");
  expect(Object.keys(statusIcons)).toEqual(["info", "success", "warning", "error"]);
  expect(statusChip.split(" ")).toContain("size-6");
});
