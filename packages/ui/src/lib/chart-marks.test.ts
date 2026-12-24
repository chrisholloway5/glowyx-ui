import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cn } from "cn";
import { clampRgb, converter, differenceCiede2000, interpolate, wcagContrast } from "culori";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  areaFills,
  type ChartTone,
  type PointShape,
  pointShapes,
  seriesStyle,
  shadeOf,
  toneStyle,
} from "./chart-marks.js";
import { barFills, chartColors, lineDashes } from "./chart-utils.js";

// jsdom replaces the global URL, which node:fs rejects, so read by directory path.
const css = readFileSync(join(import.meta.dirname, "..", "styles", "tokens.css"), "utf8");

/** Every token of tokens.css in one mode. */
function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
}
const modes = { light: tokens(":root"), dark: tokens(".dark") };
const surfaces = ["background", "card", "popover"] as const;

/** The colour a browser finds for `var(--a, var(--b, oklch(…)))`, given the tokens an app has. */
function resolve(color: string, has: Record<string, string>): string {
  const match = /^var\(--([\w-]+), (.+)\)$/.exec(color);
  if (!match) return color;
  return has[match[1] as string] ?? resolve(match[2] as string, has);
}

const eight = Array.from({ length: 8 }, (_, index) => seriesStyle(index));
const tones: ChartTone[] = ["up", "down", "neutral", "total"];

describe("seriesStyle", () => {
  it("draws the first series as Line Chart and Bar Chart do today", () => {
    expect(eight.slice(0, 5).map((style) => style.color)).toEqual([...chartColors]);
    expect(eight.slice(0, 5).map((style) => style.dash)).toEqual([...lineDashes]);
    expect(eight.slice(0, 5).map((style) => style.cap)).toEqual([
      "butt",
      "butt",
      "round",
      "butt",
      "butt",
    ]);
    const edge = "forced-colors:border-[CanvasText]";
    expect(eight.slice(0, 3).map((style) => style.fill.replace(` ${edge}`, ""))).toEqual([
      ...barFills,
    ]);
  });

  it("gives eight series eight colours, dashes, fills and shapes", () => {
    for (const field of ["color", "dash", "fill", "areaFill", "shape"] as const) {
      expect(new Set(eight.map((style) => style[field])).size, field).toBe(8);
    }
  });

  it("repeats a colour with the next dash, fill and shape, so 64 series all differ", () => {
    const ninth = seriesStyle(8);
    expect(ninth.color).toBe(eight[0]?.color);
    expect(ninth.dash).toBe(eight[1]?.dash);
    expect(ninth.fill).toBe(eight[1]?.fill);
    expect(ninth.shape).toBe(eight[1]?.shape);
    const all = Array.from({ length: 64 }, (_, index) => JSON.stringify(seriesStyle(index)));
    expect(new Set(all).size).toBe(64);
  });

  it("takes the series' own colour and keeps the rest", () => {
    expect(seriesStyle(2, "tomato")).toEqual({ ...seriesStyle(2), color: "tomato" });
    expect(seriesStyle(2, undefined)).toEqual(seriesStyle(2));
  });

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    "draws the first style for %d, which is no place",
    (index) => {
      expect(seriesStyle(index)).toEqual(seriesStyle(0));
    },
  );

  it("keeps every dash within the 16px of a legend's line", () => {
    for (const { dash } of eight) {
      const length = dash
        .split(" ")
        .filter(Boolean)
        .reduce((sum, part) => sum + Number(part), 0);
      expect(length, dash).toBeLessThanOrEqual(18);
    }
  });
});

describe("the colours", () => {
  const own = [...eight.slice(5), ...tones.slice(0, 3).map(toneStyle)].map((style) => style.color);

  it.each(own)("%s has 3:1 on every surface, with the theme's tokens and without them", (color) => {
    for (const [mode, theme] of Object.entries(modes)) {
      for (const surface of surfaces) {
        for (const has of [theme, {}]) {
          const ratio = wcagContrast(resolve(color, has), theme[surface] ?? "");
          expect(ratio, `on ${surface} in ${mode} mode`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("mix the total from the text and the card, at 3:1 on every surface", () => {
    expect(toneStyle("total").color).toBe(
      "color-mix(in oklch, var(--foreground, currentColor) 80%, var(--card, Canvas))",
    );
    for (const [mode, theme] of Object.entries(modes)) {
      const mixed = interpolate([theme.foreground ?? "", theme.card ?? ""], "oklch")(0.2);
      for (const surface of surfaces) {
        const ratio = wcagContrast(mixed, theme[surface] ?? "");
        expect(ratio, `on ${surface} in ${mode} mode`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("are told apart by people who see them all", () => {
    const distance = differenceCiede2000();
    for (const theme of Object.values(modes)) {
      const drawn = eight.map((style) => clampRgb(resolve(style.color, theme)) ?? "");
      drawn.forEach((a, i) => {
        drawn.slice(i + 1).forEach((b, k) => {
          expect(distance(a, b), `${i + 1} and ${i + k + 2}`).toBeGreaterThanOrEqual(7.5);
        });
      });
    }
  });
});

describe("shadeOf", () => {
  it("goes from the colour itself towards the card, without a turn of its hue", () => {
    expect(shadeOf("tomato", 0).fill).toBe("tomato");
    expect(shadeOf("tomato", 2).fill).toBe("color-mix(in oklab, tomato 52%, var(--card, Canvas))");
    expect(shadeOf("tomato", 9)).toEqual(shadeOf("tomato", 4));
    expect(shadeOf("tomato", Number.NaN)).toEqual(shadeOf("tomato", 0));
  });

  it("has a text at 4.5:1 on every series' colour at every level", () => {
    const luminance = converter("xyz65");
    for (const theme of Object.values(modes)) {
      for (const { color } of eight) {
        for (let level = 0; level <= 4; level++) {
          const { fill, text } = shadeOf(color, level);
          const share = Number(/ (\d+)%, var\(--card/.exec(fill)?.[1] ?? 100) / 100;
          const mixed = clampRgb(
            interpolate([theme.card ?? "", resolve(color, theme)], "oklab")(share),
          );
          // What the browser works out of `text`.
          expect(text).toContain("(0.179 - y) * 9999, 1)");
          const reads = (luminance(mixed)?.y ?? 0) < 0.179 ? "white" : "black";
          expect(wcagContrast(mixed ?? "", reads), `${color} ${level}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});

describe("toneStyle", () => {
  it("tells tones apart by their fill, not only by their colour", () => {
    for (const field of ["color", "fill", "areaFill"] as const) {
      expect(new Set(tones.map((tone) => toneStyle(tone)[field])).size, field).toBe(4);
    }
    expect(toneStyle("up").fill).toBe(barFills[1]);
    expect(toneStyle("down").fill).toBe(barFills[0]);
  });

  it("reads the theme's tokens, so a market where red means up can swap them", () => {
    expect(toneStyle("up").color).toMatch(/^var\(--chart-up, var\(--success, /);
    expect(toneStyle("down").color).toMatch(/^var\(--chart-down, var\(--destructive, /);
    expect(toneStyle("neutral").color).toMatch(/^var\(--chart-neutral, var\(--muted-foreground, /);
  });

  it("knows no other tone", () => {
    // @ts-expect-error a tone is one of four words
    const wrong = () => toneStyle("good");
    expect(wrong).toBeTypeOf("function");
    expectTypeOf<ChartTone>().toEqualTypeOf<"up" | "down" | "neutral" | "total">();
  });
});

describe("the fills", () => {
  const fills = [...eight.map((style) => style.fill), ...tones.map((tone) => toneStyle(tone).fill)];
  const areas = [...areaFills, ...tones.map((tone) => toneStyle(tone).areaFill)];

  it("lose no class when they are merged into a mark's own", () => {
    for (const fill of [...fills, ...areas]) {
      expect(cn("absolute", fill)).toBe(`absolute ${fill}`);
    }
  });

  it("have an edge on a bar and none on an area, which a polygon cuts out", () => {
    for (const fill of new Set(fills.slice(1))) {
      if (fill === barFills[0]) continue;
      expect(fill).toMatch(/(^| )border-\[[\d.]+px\] border-\(--chart-color\)( |$)/);
    }
    for (const fill of areas) expect(fill).not.toMatch(/border/);
  });

  it("keep a pattern of their own in forced colours, drawn in the system's", () => {
    // Without colours and gradients, what is left is the forced-colors classes and the edge.
    const left = (fill: string) =>
      fill
        .split(" ")
        .filter((name) => name.startsWith("forced-colors:") || name.startsWith("border-["))
        .join(" ");
    expect(new Set(eight.map((style) => left(style.fill))).size).toBe(8);
    expect(new Set(areaFills.map(left)).size).toBe(8);
    expect(new Set(tones.map((tone) => left(toneStyle(tone).fill))).size).toBe(4);
    for (const fill of [...fills.slice(3, 8), ...areaFills.slice(2)]) {
      expect(fill).toContain("forced-colors:forced-color-adjust-none");
      expect(fill).toContain("forced-colors:bg-[Canvas]");
      expect(left(fill)).not.toContain("--chart-color");
    }
    for (const fill of fills.slice(2, 8)) {
      expect(fill).toContain("forced-colors:border-[CanvasText]");
    }
  });
});

describe("pointShapes", () => {
  it("has a closed path in a 10 by 10 box for each shape", () => {
    expectTypeOf(pointShapes).toEqualTypeOf<Readonly<Record<PointShape, string>>>();
    expect(Object.keys(pointShapes)).toEqual(eight.map((style) => style.shape));
    for (const [shape, path] of Object.entries(pointShapes)) {
      expect(path, shape).toMatch(/^M[^Z]+Z(M[^Z]+Z)?$/);
      if (path.includes("a")) continue;
      const places = path.match(/-?[\d.]+/g)?.map(Number) ?? [];
      expect(places.length % 2, shape).toBe(0);
      expect(Math.min(...places), shape).toBeGreaterThanOrEqual(0);
      expect(Math.max(...places), shape).toBeLessThanOrEqual(10);
      // The middle of the shape is its value: the mean of its corners stands at 5 by 5.
      for (const axis of [0, 1]) {
        const line = places.filter((_, i) => i % 2 === axis);
        const middle = line.reduce((sum, place) => sum + place, 0) / line.length;
        expect(middle, shape).toBeCloseTo(5, 1);
      }
    }
  });
});
