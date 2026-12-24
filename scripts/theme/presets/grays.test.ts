import { oklch, parse } from "culori";
import { describe, expect, it } from "vitest";
import { isInGamut, parseColor } from "../../../packages/ui/src/lib/color-math.ts";
import { brands, brandValues } from "./brand.ts";
import { measured, themeLooks, weak } from "./colour-checks.ts";
import { grays, grayValues, quietTokens } from "./grays.ts";

const cases = themeLooks.flatMap((look) =>
  Object.entries(grays).map(([name, gray]) => ({
    name: `${name} over ${look.name}`,
    look,
    own: grayValues(gray, look.mode),
    values: { ...look.values, ...grayValues(gray, look.mode) },
  })),
);

describe("the grey presets", () => {
  it.each(cases)("$name: everything can be read and seen", ({ values }) => {
    expect(weak(values)).toEqual([]);
  });

  it.each(cases)("$name: muted words read well on the page", ({ values, look }) => {
    const words = measured(values).find(({ pair }) => pair === "muted-foreground on background");
    const least = look.mode === "light" ? 81 : 60;
    expect(Math.round(Math.abs(words?.lc ?? 0))).toBeGreaterThanOrEqual(least);
  });

  // A page picks its colour and its grey apart: 108 pairs, by day and by night.
  it.each(cases)("$name: with every brand colour", ({ values, look }) => {
    const problems = Object.entries(brands).flatMap(([name, brand]) => {
      const own = brandValues(brand, look.mode);
      return weak({ ...values, ...own, ring: own.primary }).map((pair) => `${name}: ${pair}`);
    });
    expect(problems).toEqual([]);
  });

  it("have the lightness of the default theme, and a white card by day", () => {
    const light = (text: string | undefined) => oklch(parse(text ?? ""))?.l;
    for (const { name, look, own } of cases.filter(({ look }) => look.name.includes("default"))) {
      for (const token of quietTokens) {
        if (token === "muted-foreground") continue;
        expect(light(own[token]), `${name} ${token}`).toBe(light(look.values[token]));
      }
      if (look.mode === "light") expect(own.card, name).toBe("oklch(1 0 0)");
    }
  });

  it("have no hue at all in gray, and only colours that every screen has", () => {
    for (const { name, own } of cases) {
      for (const [token, text] of Object.entries(own)) {
        const color = parseColor(text);
        expect(color && isInGamut(color), `${name} ${token} ${text}`).toBe(true);
        if (name.startsWith("gray ")) expect(oklch(parse(text))?.c, token).toBe(0);
      }
    }
  });
});
