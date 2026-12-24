/** effect-gradients.css: seventy-two fixed gradients, as a run and from a point. */
import {
  clampRgb,
  converter,
  interpolate,
  interpolatorSplineMonotone,
  type Oklab,
  type Oklch,
  type Rgb,
} from "culori";
import { type Gradient, gradientList } from "./gradient-list.ts";
import type { Sheet, Styles } from "./sheet.ts";

/** Where the middle one of the three stops stands. */
const MIDDLE = 0.55;

const toRgb = converter("rgb");
const toOklab = converter("oklab");
const toOklch = converter("oklch");
const colourOf = (stop: string) => `oklch(${stop})`;

export type { Gradient };

/** Every gradient by its name. */
export const gradients: Readonly<Record<string, Gradient>> = Object.assign(
  {},
  ...Object.values(gradientList),
);

const COUNT = 41;
export const points = Array.from({ length: COUNT }, (_, index) => index / (COUNT - 1));

/**
 * The colour at each point of the run, 0 to 1. The three stops lie on one curve in oklab: with a straight
 * run to the middle and another from there, the eye sees a crease where they meet.
 */
export function runOf([from, middle, to]: Gradient): (at: number) => Oklch {
  const stops = [from, middle, to].map((stop) => toOklab(colourOf(stop)) as Oklab);
  const channel = (name: "l" | "a" | "b") =>
    // culori spaces its values evenly, so the middle comes at half of the curve.
    interpolatorSplineMonotone(stops.map((stop) => stop[name]));
  const [l, a, b] = [channel("l"), channel("a"), channel("b")];
  return (at) => {
    const place = at <= MIDDLE ? (at / MIDDLE) * 0.5 : 0.5 + ((at - MIDDLE) / (1 - MIDDLE)) * 0.5;
    return toOklch({ mode: "oklab", l: l(place), a: a(place), b: b(place) });
  };
}

export const farthest = (one: Rgb, two: Rgb) =>
  Math.max(...(["r", "g", "b"] as const).map((name) => Math.abs(one[name] - two[name]) * 255));

const seen = (colour: Oklch) => clampRgb(toRgb(colour));

/** The run between stops at these places, as a browser draws it that mixes in oklab, or in sRGB. */
export function drawn(gradient: Gradient, places: readonly number[], space: "oklab" | "rgb") {
  const run = runOf(gradient);
  return (at: number): Rgb => {
    const next = Math.max(
      1,
      places.findIndex((place) => place >= at),
    );
    const [start = 0, end = 1] = [places[next - 1], places[next]];
    return clampRgb(
      toRgb(interpolate([run(start), run(end)], space)((at - start) / (end - start))),
    );
  };
}

/** How far a drawn run is from the true one at its worst point, in steps of 255. */
export function offBy(gradient: Gradient, places: readonly number[], space: "oklab" | "rgb") {
  const run = runOf(gradient);
  const draw = drawn(gradient, places, space);
  return points
    .map((at) => ({ at, far: farthest(seen(run(at)), draw(at)) }))
    .reduce((worst, each) => (each.far > worst.far ? each : worst));
}

/**
 * The places that need a stop: so many that a browser which only mixes in sRGB, as some did until 2024,
 * draws the same picture as one that mixes in oklab, to within three of 255 steps.
 */
export function placesOf(gradient: Gradient): number[] {
  const places = [0, MIDDLE / 2, MIDDLE, (1 + MIDDLE) / 2, 1];
  for (;;) {
    const plain = offBy(gradient, places, "rgb");
    const mixed = offBy(gradient, places, "oklab");
    const worst = plain.far > mixed.far ? plain : mixed;
    if (worst.far < 2.5) return places;
    const next = places.findIndex((place) => place >= worst.at);
    places.splice(next, 0, ((places[next - 1] ?? 0) + (places[next] ?? 1)) / 2);
  }
}

const rounded = (value: number, digits: number) => String(Number(value.toFixed(digits)));

function stopsOf(gradient: Gradient): string {
  const run = runOf(gradient);
  return placesOf(gradient)
    .map((at) => {
      const { l, c, h = 0 } = run(at);
      return `oklch(${rounded(l, 3)} ${rounded(c, 3)} ${rounded(h, 1)}) ${rounded(at * 100, 1)}%`;
    })
    .join(", ");
}

const image = (geometry: string, gradient: Gradient): Styles => ({
  "background-image": `${geometry}, ${stopsOf(gradient)})`,
  // Or the run would start again under a border that one can see through.
  "background-origin": "border-box",
  // White words on paper, where a browser leaves the fill out, would be gone.
  ...(gradient[3] === "paper" && { "print-color-adjust": "exact" }),
});
const LINE = "linear-gradient(var(--glowyx-angle, 135deg)";
const POINT = "radial-gradient(circle farthest-corner at var(--glowyx-gradient-at, 30% 20%)";

export const gradientSheet = (): Sheet => ({
  id: "effect-gradients",
  about: `Seventy-two fixed gradients, \`gradient-<name>\`, and the same colours from a point, \`radial-<name>\`.
${Object.entries(gradientList)
  .map(([mood, list]) => `  ${mood}: ${Object.keys(list).join(", ")}`)
  .join("\n")}

In the package it is glowyx-ui/themes/effect-gradients.css, for after theme.css, and without Tailwind
glowyx-ui/themes/plain/effect-gradients.css.

--glowyx-angle turns a run, --glowyx-gradient-at moves the point. The colours are the same in every theme
and mode. Which text reads on each stands in its docs.
Written by scripts/theme/effects/write.ts from gradient-list.ts. Don't edit it.`,
  classes: Object.fromEntries(
    [["gradient", LINE] as const, ["radial", POINT] as const].flatMap(([shape, geometry]) =>
      Object.entries(gradients).map(([name, gradient]) => [
        `${shape}-${name}`,
        image(geometry, gradient),
      ]),
    ),
  ),
});
