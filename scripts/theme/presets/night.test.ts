import { converter } from "culori";
import { describe, expect, it } from "vitest";
import { resolveColor } from "../resolve.ts";
import { brands, brandValues } from "./brand.ts";
import { measured, themeLooks, type Values, weak } from "./colour-checks.ts";
import { grays, grayValues } from "./grays.ts";
import { nights, nightValues } from "./night.ts";

const oklab = converter("oklab");

/** The dark of a theme, with one of the greys over it or none. */
const darks = themeLooks
  .filter(({ mode }) => mode === "dark")
  .flatMap(({ name, values }) => [
    { name, values },
    ...Object.entries(grays).map(([gray, given]) => ({
      name: `${gray} over ${name}`,
      values: { ...values, ...grayValues(given, "dark") } as Values,
    })),
  ]);

/** The colours of a dark as a night mixes them: it reads them as the theme's sources. */
const within = (night: string, values: Values): Values => {
  const found = nights[night];
  if (!found) throw new Error(`No night ${night}`);
  const sources = Object.fromEntries(
    Object.entries(values).map(([token, value]) => [`glowyx-dark-${token}`, value]),
  );
  return { ...values, ...sources, ...nightValues(found) };
};
const cases = darks.flatMap(({ name, values }) =>
  Object.keys(nights).map((night) => ({
    name: `${night}, ${name}`,
    night,
    own: values,
    values: within(night, values),
  })),
);

describe("the night presets", () => {
  it.each(cases)("$name: everything can be read and seen, with every brand", ({ values }) => {
    expect(weak(values)).toEqual([]);
    const problems = Object.entries(brands).flatMap(([name, brand]) => {
      const own = brandValues(brand, "dark");
      return weak({ ...values, ...own, ring: own.primary }).map((pair) => `${name}: ${pair}`);
    });
    expect(problems).toEqual([]);
  });

  it.each(cases.filter(({ night }) => night === "dim"))(
    "$name: muted words are clear",
    ({ values }) => {
      const words = measured(values).filter(({ pair }) => pair.startsWith("muted-foreground on "));
      expect(Math.min(...words.map(({ lc }) => Math.abs(lc)))).toBeGreaterThan(70);
    },
  );

  it.each(cases.filter(({ night }) => night === "black"))(
    "$name: only the page is black",
    ({ values }) => {
      const light = (token: string) => oklab(resolveColor(`var(--${token})`, values))?.l ?? 0;
      expect(light("background")).toBeCloseTo(0, 5);
      for (const [below, above] of [
        ["background", "card"],
        ["card", "popover"],
        ["popover", "muted"],
      ] as const) {
        expect(light(above), `${above} on ${below}`).toBeGreaterThan(light(below) + 0.04);
      }
    },
  );

  it.each(cases.filter(({ night }) => night === "normal"))(
    "$name: is the theme's own",
    ({ own, values }) => {
      for (const token of Object.keys(
        nightValues(nights.normal ?? { with: "black", own: {} as never }),
      )) {
        const [before, after] = [own, values].map((from) =>
          oklab(resolveColor(`var(--${token})`, from)),
        );
        expect(after?.l, token).toBeCloseTo(before?.l ?? 0, 5);
        expect(after?.a, token).toBeCloseTo(before?.a ?? 0, 5);
        expect(after?.b, token).toBeCloseTo(before?.b ?? 0, 5);
      }
    },
  );
});
