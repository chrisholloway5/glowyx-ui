/**
 * What the pictures of the template Magazine are drawn with. Each of them is cut by a level: a thing stands in
 * the air above it, and below it once more, a step aside and in the colour of the water, as water shows it.
 */
import { formatHex, interpolate } from "culori";
import { seeded } from "../../../packages/ui/src/lib/seeded-random.ts";

/**
 * What matters stands in a field of 1200 by 800, from 0 to 1200. The file is wider, from LEFT to RIGHT: a card
 * shows its middle, and the band above an article all of it, so whatever goes on beside the thing goes on there.
 */
export const WIDTH = 1200;
export const HEIGHT = 800;
export const LEFT = -900;
export const RIGHT = 2100;

/** The inks. No picture has another one, but for what water makes of them. */
const inks = {
  ink: "#0d2a33",
  petrol: "#0c4a5b",
  sea: "#2b7183",
  mist: "#a9cbcd",
  pale: "#eef4f1",
  yellow: "#f5c62f",
  amber: "#d99a21",
  sand: "#e3c79a",
  wood: "#b97a45",
  bark: "#7d4b2c",
  red: "#c8452d",
  green: "#5f8a5b",
  moss: "#39604c",
} as const;
export type Ink = keyof typeof inks;
export type Inks = Record<Ink, string>;

/** What is around the thing: the air, the strip above the level, the water, and the water further down. */
export interface Weather {
  air: string;
  low?: string;
  water: string;
  deep: string;
  /** How much of its own colour a thing keeps below the level: 0 to 1. */
  keeps?: number;
}
export const weathers = {
  /** Oilskin. */
  noon: { air: inks.yellow, water: "#0c4a5b", deep: "#093c4b" },
  morning: { air: "#cfe2e0", water: "#17586a", deep: "#0e4757" },
  fog: { air: "#dfe7e3", low: "#d3dfdc", water: "#5d8f98", deep: "#4a7e89", keeps: 0.5 },
  dusk: { air: "#d8674a", low: "#e2805a", water: "#153f50", deep: "#0f3341" },
  night: { air: "#0f3341", low: "#143d4d", water: "#081f28", deep: "#06181f", keeps: 0.34 },
  rain: { air: "#7fa9b0", water: "#0d3f4f", deep: "#0a3341" },
  lamp: { air: "#f0dcb4", water: "#8a4a2a", deep: "#743c21", keeps: 0.46 },
  /** Below the level is soil, and what is in it is pale. */
  earth: { air: "#e9e3c8", water: "#4a3527", deep: "#3a291e", keeps: 0.62 },
  meadow: { air: "#c9d9a9", water: "#4a3527", deep: "#3a291e", keeps: 0.62 },
  /** The level is the top of a table or a bench. */
  bench: { air: "#dfe9e6", water: "#0f5265", deep: "#0c4556", keeps: 0.42 },
  sun: { air: "#f2d163", water: "#1a6071", deep: "#114e5e" },
} satisfies Record<string, Weather>;

/** The first colour with this much of the second in it. */
export const mix = (one: string, other: string, share: number): string =>
  formatHex(interpolate([one, other], "oklab")(share)) ?? one;

/** Numbers from 0 to 1 that look thrown and are the same every time. */
export const dice = (seed: string): (() => number) =>
  seeded([...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) | 0, 7));
export const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);
const short = (value: number): string => String(Math.round(value * 10) / 10);
const whole = (value: number): string => String(Math.round(value));

export type Point = readonly [x: number, y: number];
export interface Pen {
  stroke?: string;
  width?: number;
  /** Flat ends in place of round ones. */
  flat?: boolean;
  dash?: string;
}
const penOf = ({ stroke, width = 6, flat, dash }: Pen) =>
  stroke
    ? ` stroke="${stroke}" stroke-width="${short(width)}"${flat ? "" : ' stroke-linecap="round" stroke-linejoin="round"'}${dash ? ` stroke-dasharray="${dash}"` : ""}`
    : "";
export const path = (d: string, fill = "none", pen: Pen = {}): string =>
  `<path d="${d}" fill="${fill}"${penOf(pen)}/>`;
export const linesOf = (points: readonly Point[]): string =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${short(x)} ${short(y)}`).join("");
export const shape = (points: readonly Point[], fill: string, pen?: Pen): string =>
  path(`${linesOf(points)}Z`, fill, pen);
export const line = (points: readonly Point[], stroke: string, width = 6, pen: Pen = {}): string =>
  path(linesOf(points), "none", { stroke, width, ...pen });

/** A soft line through all points; `closed` for an outline. */
export function through(points: readonly Point[], closed = false): string {
  const count = points.length;
  const at = (i: number): Point =>
    (closed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))]) as Point;
  let d = `M${whole(at(0)[0])} ${whole(at(0)[1])}`;
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${whole(b[0] + (c[0] - a[0]) / 6)} ${whole(b[1] + (c[1] - a[1]) / 6)} ${whole(c[0] - (e[0] - b[0]) / 6)} ${whole(c[1] - (e[1] - b[1]) / 6)} ${whole(c[0])} ${whole(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}
export const blob = (points: readonly Point[], fill: string, pen?: Pen): string =>
  path(through(points, true), fill, pen);
export const curve = (points: readonly Point[], stroke: string, width = 6, pen: Pen = {}): string =>
  path(through(points), "none", { stroke, width, ...pen });
export const disc = (x: number, y: number, r: number, fill: string, pen: Pen = {}): string =>
  `<circle cx="${short(x)}" cy="${short(y)}" r="${short(r)}" fill="${fill}"${penOf(pen)}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, pen: Pen = {}) =>
  `<ellipse cx="${short(x)}" cy="${short(y)}" rx="${short(rx)}" ry="${short(ry)}" fill="${fill}"${penOf(pen)}/>`;
export const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  r = 0,
  pen: Pen = {},
) =>
  `<rect x="${short(x)}" y="${short(y)}" width="${short(w)}" height="${short(h)}"${r ? ` rx="${short(r)}"` : ""} fill="${fill}"${penOf(pen)}/>`;
export const turned = (angle: number, x: number, y: number, inside: string): string =>
  `<g transform="rotate(${short(angle)} ${short(x)} ${short(y)})">${inside}</g>`;
export const moved = (x: number, y: number, inside: string, scale = 1): string =>
  `<g transform="translate(${short(x)} ${short(y)})${scale === 1 ? "" : ` scale(${scale})`}">${inside}</g>`;

let parts = 0;
/** Shows of `inside` only what lies in the form that `d` or the elements in `form` draw. */
export function within(form: string, inside: string): string {
  const id = `c${parts++}`;
  return `<clipPath id="${id}">${form}</clipPath><g clip-path="url(#${id})">${inside}</g>`;
}

export interface Drawn {
  weather: Weather;
  /** How high the level is, from the top. */
  level: number;
  /** How far aside the water shows what stands in it. */
  aside?: number;
  /** Behind everything: a sun, a wall, houses. It isn't seen below the level. */
  behind?: (inks: Inks) => string;
  /** The thing. It is drawn twice, and the second time in the colours of the water. */
  thing: (inks: Inks) => string;
  /** The thing as the water shows it, if that is another one: what is left at low water, or a mirror. */
  below?: (inks: Inks) => string;
  /** On top of everything. */
  front?: (inks: Inks) => string;
  /** How many strokes there are on the water. */
  waves?: number;
}

/** The whole picture as a file. `square` is for the small ones, which nothing goes on beside. */
export function picture(name: string, drawn: Drawn, square?: number): string {
  const [left, right] = square ? [0, square] : [LEFT, RIGHT];
  const [width, height] = [right - left, square ?? HEIGHT];
  parts = 0;
  const {
    weather,
    level,
    aside = 16,
    behind,
    thing,
    below = thing,
    front,
    waves = square ? 9 : 22,
  } = drawn;
  const { air, low, water, deep, keeps = 0.4 } = weather;
  const throwing = dice(name);
  const wet = Object.fromEntries(
    Object.entries(inks).map(([key, colour]) => [key, mix(water, colour, keeps)]),
  ) as Inks;
  const stroke = mix(water, inks.pale, 0.32);
  // Long ones near the level and short ones further down, as one sees water from a quay.
  const count = Math.round((waves * width) / (square ?? WIDTH));
  const strokes = range(count).map((i) => {
    const far = (i + throwing() * 0.8) / count;
    const y = level + 14 + far ** 1.7 * (height - level - 30);
    const long = (1 - far * 0.75) * (60 + throwing() * 190) * (square ? 0.4 : 1);
    const x = left + throwing() * (width + long) - long;
    return `M${short(x)} ${short(y)}h${short(long)}`;
  });
  const above = `<path d="M${left} 0H${right}V${short(level)}H${left}z"/>`;
  const inside = [
    box(left, 0, width, level + 1, air),
    low && box(left, level - (level * 2) / 7, width, (level * 2) / 7 + 1, low),
    behind && within(above, behind(inks)),
    box(left, level, width, height - level, water),
    box(left, level + (height - level) * 0.55, width, (height - level) * 0.45 + 1, deep),
    within(above, thing(inks)),
    within(
      `<path d="M${left} ${short(level)}H${right}V${height}H${left}z"/>`,
      moved(aside, 0, below(wet)),
    ),
    waves > 0 && path(strokes.join(""), "none", { stroke, width: 3 }),
    path(`M${left} ${short(level)}H${right}`, "none", {
      stroke: mix(water, inks.pale, 0.72),
      width: 5,
    }),
    front?.(inks),
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" role="presentation" width="${width}" height="${height}" viewBox="${left} 0 ${width} ${height}">${inside.filter(Boolean).join("")}</svg>\n`;
}
