import { converter } from "culori";
import { describe, expect, it } from "vitest";
import { loadItems } from "../../items/load.ts";
import { resolveColor } from "../resolve.ts";
import { brands, brandValues } from "./brand.ts";
import { measured, ratioOf, themeLooks, type Values, weak } from "./colour-checks.ts";
import { contrastValues, tones } from "./contrast.ts";
import { grays, grayValues } from "./grays.ts";
import { nights, nightValues } from "./night.ts";
import { leastDanger, signalValues } from "./signals.ts";

type Mode = "light" | "dark";
const oklch = converter("oklch");

/** Another set of colours in a theme, as the sources that a night and this mode read. */
const asSources = (values: Values, mode: Mode): Values => ({
  ...values,
  ...Object.fromEntries(
    Object.entries(values).map(([token, value]) => [`glowyx-${mode}-${token}`, value]),
  ),
});
const lifted = (values: Values, mode: Mode): Values => ({ ...values, ...contrastValues(mode) });

/** The colours of a chart keep what they have. */
const besideCharts = (pairs: readonly string[]) =>
  pairs.filter((pair) => !/ chart-(?!grid|axis)/.test(pair));

/** The files of the themes that say in their entry that their main colour has no hue. */
const hueless = (await loadItems()).flatMap((item) =>
  item.kind === "theme" && "hueless" in item && item.hueless ? [`${item.id}.css`] : [],
);

const cases = themeLooks.flatMap(({ name, mode, values: own }) =>
  [["its own grey", {}] as const, ...Object.entries(grays)].flatMap(([gray, each]) => {
    const quiet = "hue" in each ? grayValues(each, mode) : {};
    const darks = mode === "dark" ? Object.entries(nights) : [["no night", undefined] as const];
    return darks.map(([night, given]) => ({
      name: `${name}, ${gray}, ${night}`,
      mode,
      own,
      isHueless: hueless.some((file) => name.startsWith(file)),
      /** With each brand, and with and without the clear signals. */
      looks: [undefined, ...Object.values(brands)].flatMap((brand) =>
        [false, true].map((clear): Values => {
          const values = asSources(
            {
              ...own,
              ...quiet,
              ...(brand && brandValues(brand, mode)),
              ...(clear && signalValues(mode)),
            },
            mode,
          );
          return given ? { ...values, ...nightValues(given, clear ? leastDanger : 0) } : values;
        }),
      ),
    }));
  }),
);

describe("the mode for more contrast", () => {
  it.each(cases)("$name: words have 7:1 and lines 4.5:1, with every brand", ({ looks, mode }) => {
    for (const look of looks) {
      const values = lifted(look, mode);
      expect(besideCharts(weak(values, { text: 7, edge: 4.5 }))).toEqual([]);
      for (const surface of ["background", "card", "popover"]) {
        for (const line of ["border", "input", "ring"]) {
          const ratio = ratioOf(`var(--${line})`, `var(--${surface})`, values);
          expect(ratio, `${line} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it.each(cases)("$name: the label of a filled tone has 7.5:1", ({ looks, mode }) => {
    for (const look of looks) {
      const values = lifted(look, mode);
      for (const tone of Object.keys(tones)) {
        const label = ratioOf(`var(--${tone}-foreground)`, `var(--${tone})`, values);
        expect(label, tone).toBeGreaterThanOrEqual(7.5);
      }
      for (const tone of ["primary", "destructive"]) {
        const [rest = 0, hover = 0, active = 0] = ["", "-hover", "-active"].map((state) =>
          ratioOf(`var(--${tone}-foreground)`, `var(--${tone}${state})`, values),
        );
        expect(hover, `${tone} under the pointer`).toBeGreaterThan(rest);
        expect(active, `${tone} pressed`).toBeGreaterThan(hover);
      }
    }
  });

  it("under the pointer goes on from an app's own main colour, which its label is made for", () => {
    const ours = themeLooks.find((look) => look.mode === "light")?.values ?? {};
    const app = { primary: "oklch(0.87 0.17 90)", "primary-foreground": "oklch(0.2 0.03 90)" };
    const values = { ...lifted(asSources(ours, "light"), "light"), ...app };
    const label = ratioOf("var(--primary-foreground)", "var(--primary-hover)", values);
    expect(label).toBeGreaterThanOrEqual(4.5);
  });

  it.each(cases)("$name: the main colour keeps its hue", ({ looks, mode, own, isHueless }) => {
    for (const look of looks) {
      const [before, after] = [look, lifted(look, mode)].map((values) =>
        oklch(resolveColor("var(--primary)", values)),
      );
      // Black, white or a grey gets no hue either, until a brand colour is laid over the theme. This mode
      // moves it towards the text, so with one of our tinted greys it may have as much of a tint as that.
      if (isHueless && look.primary === own.primary) {
        const text = oklch(resolveColor("var(--foreground)", lifted(look, mode)));
        expect(before?.c ?? 0).toBeLessThan(0.01);
        expect(after?.c ?? 0).toBeLessThan(Math.max(0.01, text?.c ?? 0));
        continue;
      }
      const turned = Math.abs((((before?.h ?? 0) - (after?.h ?? 0) + 540) % 360) - 180);
      expect(turned).toBeLessThan(15);
      expect(after?.c ?? 0, "without a hue the theme's entry says hueless").toBeGreaterThan(0.03);
    }
  });

  it("is needed: without it the default theme has words and lines below that", () => {
    for (const { values } of themeLooks) {
      const found = measured(values).filter(({ use, ratio }) => ratio < (use === "text" ? 7 : 4.5));
      expect(found.length).toBeGreaterThan(10);
    }
  });
});
