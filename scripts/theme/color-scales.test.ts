import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { inGamut, parse, rgb, wcagContrast } from "culori";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import { colorFamilies } from "../../packages/ui/src/lib/color-scales.ts";
import { repo } from "../items/load.ts";
import { COLORS, colorSheets, onGround, scaleOf } from "./color-scales.ts";

const styles = join(repo, COLORS, "..");
const both = colorFamilies.flatMap((family) =>
  (["light", "dark"] as const).map((mode) => ({ family, mode, ...scaleOf(family, mode) })),
);

describe.each(both)("$family by $mode", ({ steps, films, on }) => {
  const step = (number: number) => steps[number - 1] ?? "";
  const contrast = (one: number, other: number) => wcagContrast(step(one), step(other));

  it("does the job of each step", () => {
    for (const under of [1, 2]) expect(contrast(8, under)).toBeGreaterThanOrEqual(3);
    for (const under of [1, 2, 3, 4, 5]) {
      expect(contrast(11, under), `11 on ${under}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(12, under), `12 on ${under}`).toBeGreaterThanOrEqual(7);
    }
    for (const solid of [9, 10]) {
      expect(wcagContrast(on, step(solid)), `on ${solid}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(step(10)).not.toBe(step(9));
  });

  it("goes from the page to the edge of a control step by step", () => {
    const away = [1, 2, 3, 4, 5, 6, 7, 8].map((number) => contrast(number, 1));
    away.slice(1).forEach((ratio, i) => {
      expect(ratio, `step ${i + 2}`).toBeGreaterThan((away[i] ?? 0) + 0.02);
    });
  });

  it("stays inside sRGB", () => {
    const inside = inGamut("rgb");
    expect([...steps, ...films].filter((color) => !inside(color))).toEqual([]);
  });

  it("looks the same as a film over step 1", () => {
    films.forEach((film, i) => {
      const { r, g, b } = rgb(step(i + 1)) ?? { r: 0, g: 0, b: 0 };
      onGround(film, step(1)).forEach((seen, channel) => {
        const off = Math.abs(seen - ([r, g, b][channel] ?? 0)) * 255;
        expect(off, `film ${i + 1}`).toBeLessThanOrEqual(0.5);
      });
    });
  });
});

describe("the families", () => {
  it("are as light as one another at the same step, so that one can stand for the other", () => {
    for (const mode of ["light", "dark"]) {
      for (const number of [1, 2, 3, 4, 5, 6, 7, 8, 11, 12]) {
        const lights = both
          .filter((scale) => scale.mode === mode)
          .map(({ steps }) => (parse(steps[number - 1] ?? "") as { l: number }).l);
        const spread = Math.max(...lights) - Math.min(...lights);
        expect(spread, `step ${number} by ${mode}`).toBeLessThan(0.03);
      }
    }
  });
});

describe("the files", () => {
  const sheets = colorSheets();

  it("are what the script writes: node scripts/theme/color-scales.ts", () => {
    const there = ["colors.css", ...readdirSync(join(styles, "colors")).map((f) => `colors/${f}`)];
    expect(there.sort()).toEqual(Object.keys(sheets).sort());
    for (const [path, css] of Object.entries(sheets)) {
      expect(readFileSync(join(styles, path), "utf8"), path).toBe(css);
    }
  });

  it("bring one family without the others", () => {
    const names = sheets["colors/teal.css"]?.match(/--(?:glowyx|color)-[a-z]+/g) ?? [];
    expect([...new Set(names)].sort()).toEqual(["--color-teal", "--glowyx-teal"]);
  });

  it("give Tailwind its classes, and leave its own as they are", async () => {
    const tailwind = createRequire(import.meta.url).resolve("tailwindcss/index.css");
    const { build } = await compile('@import "tailwindcss"; @import "red";', {
      loadStylesheet: async (id, base) => ({
        base,
        path: id,
        content: id === "red" ? (sheets["colors/red.css"] ?? "") : readFileSync(tailwind, "utf8"),
      }),
    });
    const css = build(["bg-red-3", "text-red-11", "bg-red-300", "bg-red-a3", "text-red-on"]);
    expect(css).toContain("background-color: var(--glowyx-red-3)");
    expect(css).toContain("color: var(--glowyx-red-11)");
    expect(css).toContain("background-color: var(--color-red-300)");
    expect(css).toContain("background-color: var(--glowyx-red-a3)");
    expect(css).toContain("color: var(--glowyx-red-on)");
  });
});
