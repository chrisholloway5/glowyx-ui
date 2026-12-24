import { type Color, converter, differenceCiede2000, parse, toGamut } from "culori";
import { describe, expect, it } from "vitest";
import { resolveColor } from "../resolve.ts";
import { ratioOf, themeLooks, type Values, weak } from "./colour-checks.ts";
import { grays, grayValues } from "./grays.ts";
import { nights, nightValues } from "./night.ts";
import { leastDanger, signals, signalValues } from "./signals.ts";

const four = ["success", "warning", "info", "destructive"] as const;

/**
 * What a colour becomes without one of the three kinds of cones, in light and not in sRGB's steps: the
 * matrices of Machado, Oliveira and Fernandes, 2009, https://doi.org/10.1109/TVCG.2009.113.
 */
const sights: Readonly<Record<string, readonly (readonly [number, number, number])[]>> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};
const toLight = converter("lrgb");
const shown = toGamut("rgb", "oklch");
const apart = differenceCiede2000();

function seenWith(sight: string, colour: string): Color {
  const { r, g, b } = toLight(shown(parse(colour) ?? "black"));
  const [red = 0, green = 0, blue = 0] = (sights[sight] ?? []).map(([ofRed, ofGreen, ofBlue]) =>
    Math.min(1, Math.max(0, ofRed * r + ofGreen * g + ofBlue * b)),
  );
  return { mode: "lrgb", r: red, g: green, b: blue };
}

/** How far the closest two of the four are from each other. */
const closest = (sight: string, values: Values) => {
  const seen = four.map((token) => seenWith(sight, resolveColor(`var(--${token})`, values)));
  return Math.min(
    ...seen.flatMap((one, index) => seen.slice(index + 1).map((other) => apart(one, other))),
  );
};

const cases = themeLooks.flatMap(({ name, mode, values: own }) =>
  [
    ["its own grey", {}],
    ...Object.entries(grays).map(([gray, each]) => [gray, grayValues(each, mode)]),
  ]
    .map(([gray, quiet]) => ({
      gray,
      day: { ...own, ...(quiet as Values), ...signalValues(mode) },
    }))
    .flatMap(({ gray, day }) => {
      const sources = Object.fromEntries(
        Object.entries(day).map(([token, value]) => [`glowyx-dark-${token}`, value]),
      );
      const darks = mode === "dark" ? Object.entries(nights) : [];
      return [
        { name: `${name}, ${gray}`, mode, values: day as Values },
        ...darks.map(([night, given]) => ({
          name: `${name}, ${gray}, ${night}`,
          mode,
          values: { ...day, ...sources, ...nightValues(given, leastDanger) } as Values,
        })),
      ];
    }),
);

describe("the clear signals", () => {
  it.each(cases)("$name: everything can be read and seen", ({ mode, values }) => {
    expect(weak(values)).toEqual([]);
    for (const token of four) {
      const label = ratioOf(`var(--${token}-foreground)`, `var(--${token})`, values);
      expect(label, `the label on ${token}`).toBeGreaterThanOrEqual(5);
      // Yellow has no edge on white in any theme: its label and icon are dark.
      if (token === "warning" && mode === "light") continue;
      for (const surface of ["background", "card", "popover"]) {
        const edge = ratioOf(`var(--${token})`, `var(--${surface})`, values);
        expect(edge, `${token} on ${surface}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it.each(cases)(
    "$name: no two of the four come close, whatever cones are missing",
    ({ values }) => {
      for (const sight of Object.keys(sights)) {
        expect(closest(sight, values), sight).toBeGreaterThanOrEqual(13);
      }
    },
  );

  it("are needed: the default theme's come close", () => {
    const least = themeLooks.flatMap(({ values }) =>
      Object.keys(sights).map((sight) => closest(sight, values)),
    );
    expect(Math.max(...least)).toBeLessThan(13);
  });

  it("change status colours alone", () => {
    expect(
      Object.keys(signals).filter((token) => !/^(success|warning|info|destructive)\b/.test(token)),
    ).toEqual([]);
  });
});
