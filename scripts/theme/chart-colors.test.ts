import {
  type Color,
  differenceCiede2000,
  filterDeficiencyDeuter,
  filterDeficiencyProt,
  parse,
  wcagContrast,
} from "culori";
import { describe, expect, it } from "vitest";
import { chartTextName, textOn, withChartText } from "./chart-text.ts";
import { everyLook } from "./resolve.ts";

/** What a palette has to pass in each theme and mode. Its contrast with the page is in contrast.test.ts. */

// The greys of the wireframe mode are told apart by dash, shape and pattern.
const looks = everyLook().filter(({ name }) => !name.startsWith("the wireframe"));
const twelve = Array.from({ length: 12 }, (_, i) => `chart-${i + 1}`);
const steps = (kind: string) => Array.from({ length: 7 }, (_, i) => `chart-${kind}-${i + 1}`);

const distance = differenceCiede2000();
const sights: Readonly<Record<string, (color: Color) => Color>> = {
  "every colour": (color) => color,
  "no green": filterDeficiencyDeuter(1),
  "no red": filterDeficiencyProt(1),
};

/** All blues, on purpose: there the pattern tells the series apart. */
const least = (name: string) => (name.startsWith("theme-porcelain") ? 5.4 : 7.5);

describe.each(looks)("the charts of $name", ({ name, mode, values }) => {
  const colour = (token: string) => {
    const found = parse(values[token] ?? "");
    if (!found) throw new Error(`--${token} is no colour`);
    return found;
  };
  const light = (token: string) => (colour(token) as { l: number }).l;

  it.each(Object.entries(sights))("tell twelve series apart for eyes that see %s", (_, seen) => {
    const colours = twelve.map((token) => seen(colour(token)));
    colours.forEach((one, i) => {
      colours.slice(0, i).forEach((other, k) => {
        const pair = `chart-${k + 1} and chart-${i + 1}`;
        expect(distance(one, other), pair).toBeGreaterThanOrEqual(least(name));
      });
    });
  });

  it("go from faint to strong in even steps", () => {
    const lights = steps("scale").map(light);
    const gaps = lights
      .slice(1)
      .map((l, i) => (l - (lights[i] ?? 0)) * (mode === "light" ? -1 : 1));
    expect(Math.min(...gaps)).toBeGreaterThan(0.05);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.01);
  });

  it("weigh both sides of a middle the same", () => {
    const lights = steps("diverging").map(light);
    const away = mode === "light" ? -1 : 1;
    for (const i of [0, 1, 2]) {
      expect(lights[i]).toBeCloseTo(lights[6 - i] ?? 0, 2);
      expect(((lights[i] ?? 0) - (lights[i + 1] ?? 0)) * away).toBeGreaterThan(0.05);
    }
  });

  it("have the text on each colour that reads best", () => {
    for (const token of [...twelve, ...steps("scale"), ...steps("diverging")]) {
      expect(values[chartTextName(token) ?? ""], token).toBe(textOn(values[token] ?? ""));
    }
  });
});

describe("withChartText", () => {
  it("adds what a theme leaves out, and keeps what it says", () => {
    const given = { primary: "oklch(0.5 0.2 265)", "chart-2": "oklch(0.9 0.1 90)" };
    expect(withChartText(given)).toEqual({ ...given, "chart-on-2": "oklch(0 0 0)" });
    expect(withChartText({ ...given, "chart-on-2": "red" })["chart-on-2"]).toBe("red");
  });

  it("finds a text with 4.5:1 on any colour at all", () => {
    expect(chartTextName("chart-diverging-4")).toBe("chart-diverging-on-4");
    expect(chartTextName("chart-on-4")).toBeUndefined();
    for (let l = 0; l <= 1; l += 0.01) {
      const grey = `oklch(${l.toFixed(2)} 0 0)`;
      expect(wcagContrast(textOn(grey), grey), grey).toBeGreaterThanOrEqual(4.5);
    }
  });
});
