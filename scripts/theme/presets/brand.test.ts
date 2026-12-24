import { describe, expect, it } from "vitest";
import { isInGamut, parseColor } from "../../../packages/ui/src/lib/color-math.ts";
import { brands, brandValues } from "./brand.ts";
import { measured, ratioOf, themeLooks, weak } from "./colour-checks.ts";
import { grays, grayValues } from "./grays.ts";

const cases = themeLooks.flatMap((look) =>
  Object.entries(brands).map(([name, brand]) => {
    const own = brandValues(brand, look.mode);
    return {
      name: `${name} over ${look.name}`,
      own,
      values: {
        ...look.values,
        ...own,
        ring: own.primary,
        "glow-1": brandValues(brand, "dark").primary,
      },
    };
  }),
);

describe("the brand presets", () => {
  it.each(cases)("$name: everything can be read and seen", ({ values }) => {
    expect(weak(values)).toEqual([]);
  });

  it.each(cases)(
    "$name: a label reads well, better under the pointer and pressed",
    ({ values }) => {
      const all = measured(values);
      const labels = ["primary", "primary-hover", "primary-active"].map((fill) =>
        all.find(({ pair }) => pair === `primary-foreground on ${fill}`),
      );
      const [resting = 0, hover = 0, press = 0] = labels.map((label) => label?.ratio);
      expect(resting).toBeGreaterThanOrEqual(5);
      expect(hover).toBeGreaterThan(resting * 1.1);
      expect(press).toBeGreaterThan(hover * 1.1);
      for (const label of labels) expect(Math.round(Math.abs(label?.lc ?? 0))).toBeGreaterThan(59);
    },
  );

  // Components set words in the main colour on a quiet fill, and on a tint of that colour. A screen
  // rounds each colour to one of 256 steps, which costs up to 0.02 of the 4.5.
  it.each(cases)("$name: words in it read on a quiet fill with every grey", ({ own, values }) => {
    const mode = own["primary-foreground"].includes("0.99 ") ? "light" : "dark";
    const problems = [{}, ...Object.values(grays).map((gray) => grayValues(gray, mode))].flatMap(
      (quiet) =>
        [
          "var(--muted)",
          "color-mix(in oklab, var(--primary) 10%, var(--card))",
          "color-mix(in oklab, var(--primary) 10%, var(--background))",
        ]
          .map((fill) => ratioOf("var(--primary)", fill, { ...values, ...quiet }))
          .filter((ratio) => ratio < 4.52),
    );
    expect(problems).toEqual([]);
  });

  it("are colours that every screen has", () => {
    const strange = cases.flatMap(({ name, own }) =>
      Object.entries(own).flatMap(([token, text]) => {
        const color = parseColor(text);
        return color && isInGamut(color) ? [] : [`${name}: ${token} ${text}`];
      }),
    );
    expect(strange).toEqual([]);
  });
});
