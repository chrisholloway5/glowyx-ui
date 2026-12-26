/** The patterns of CSS as shapes: Figma's gradients don't begin again where they end. */
import { type CssGradient, coloursOf, type Spot } from "./gradients.ts";
import type { Rect } from "./page/read.ts";

/** More of them would be no pattern but a drawing that nobody could work with. */
const MOST = 400;

const short = (x: number) => String(Math.round(x * 1000) / 1000 + 0);

/** What of a polygon lies where `side` isn't below 0. */
const half = (points: readonly Spot[], side: (point: Spot) => number): Spot[] =>
  points.flatMap((point, at) => {
    const next = points[(at + 1) % points.length] ?? point;
    const [a, b] = [side(point), side(next)];
    const share = a / (a - b);
    const crossing: Spot[] =
      a < 0 === b < 0
        ? []
        : [[point[0] + (next[0] - point[0]) * share, point[1] + (next[1] - point[1]) * share]];
    return a >= 0 ? [point, ...crossing] : crossing;
  });

export interface Stripes {
  /** Which of the gradient's colours they have. */
  colour: number;
  data: string;
}

/** The stripes of a gradient that begins again, for each of its colours. Nothing where one turns into the next. */
export function stripesOf(
  { kind, repeats, at, colours, from, to }: CssGradient,
  [width, height]: Spot,
): Stripes[] | undefined {
  const [first = 0, last = 0] = [at[0], at.at(-1)];
  const period = last - first;
  if (kind !== "linear" || !repeats || period <= 0 || at.length / period > MOST) return undefined;
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = dx * dx + dy * dy || 1;
  const share = ([x, y]: Spot) => ((x - from[0]) * dx + (y - from[1]) * dy) / long;
  const corners: Spot[] = [
    ...[[0, 0] as const, [width, 0] as const, [width, height] as const, [0, height] as const],
  ];
  const found: Stripes[] = [];
  for (const [index, begins] of at.entries()) {
    const ends = at[index + 1];
    if (ends === undefined || ends - begins < 1e-6) continue;
    if (colours[index] !== colours[index + 1]) return undefined;
    const shapes: string[] = [];
    for (let turn = Math.floor(-ends / period); begins + turn * period < 1; turn++) {
      const [low, high] = [begins + turn * period, ends + turn * period];
      const shape = half(
        half(corners, (point) => share(point) - low),
        (point) => high - share(point),
      );
      const [start, ...rest] = shape.map(([x, y]) => `${short(x)} ${short(y)}`);
      // Two corners alone are a line without a width, just at the edge.
      if (new Set([start, ...rest]).size > 2)
        shapes.push(`M ${start} ${rest.map((point) => `L ${point}`).join(" ")} Z`);
    }
    found.push({ colour: index, data: shapes.join(" ") });
  }
  return found;
}

/** A pattern as lines in dashes. */
export interface Dashes {
  /** Which of the gradient's colours they have, and which are around them. */
  colour: number;
  around: number[];
  /** A line for each row, and the pen that makes the pattern of it. */
  data: string;
  weight: number;
  dash: [number, number];
  cap: "ROUND" | "NONE";
}

/** The dots of a round gradient that lies in a box again and again, as round dashes. */
export function dotsOf(
  { kind, repeats, at, colours, from, to: [across, down] }: CssGradient,
  [x, y, wide, high]: Rect,
  [width, height]: Spot,
): Dashes | undefined {
  if (kind !== "radial" || repeats || Math.abs(across - down) > 0.01) return undefined;
  const other = colours.findIndex((colour) => colour !== colours[0]);
  if (other < 1) return undefined;
  // It is soft at its edge, which is as if it ended in the middle of that.
  const size = (((at[other - 1] ?? 0) + (at[other] ?? 0)) / 2) * across;
  const places = (corner: number, step: number, whole: number) => {
    const first = corner - Math.ceil((corner + size) / step) * step;
    const count = Math.ceil((whole + size - first) / step);
    return Array.from({ length: count }, (_, turn) => first + turn * step).filter(
      (place) => place > -size && place < whole + size,
    );
  };
  const [columns, rows] = [places(x + from[0], wide, width), places(y + from[1], high, height)];
  const [left = 0, right = 0] = [columns[0], columns.at(-1)];
  if (columns.length * rows.length === 0 || rows.length > MOST) return undefined;
  return {
    colour: 0,
    around: colours.flatMap((_, index) => (index < other ? [] : [index])),
    data: rows
      .map((row) => `M ${short(left)} ${short(row)} L ${short(right + 0.01)} ${short(row)}`)
      .join(" "),
    weight: 2 * size,
    dash: [0.01, wide - 0.01],
    cap: "ROUND",
  };
}

/** Squares in two colours by turns, as they lie behind what one can see through. */
export function chequersOf(
  css: string,
  [x, y, wide, high]: Rect,
  [width, height]: Spot,
): Dashes | undefined {
  // In each quarter of the way round, the second colour takes the place of the first.
  const quarters = /^repeating-conic-gradient\(.* 0(?:deg|%), .* 25%, .* 0(?:deg|%), .* 50%\)$/s;
  if (!quarters.test(css) || height / high > MOST) return undefined;
  const [a, b, c, d] = coloursOf(css);
  if (a !== b || c !== d) return undefined;
  const lines: string[] = [];
  for (let row = y; row < height; row += high)
    for (const [down, side] of [
      [high / 4, wide / 2],
      [(3 * high) / 4, 0],
    ] as const)
      if (row + down < height)
        lines.push(
          `M ${short(x + side)} ${short(row + down)} L ${short(width)} ${short(row + down)}`,
        );
  return {
    ...{ colour: 0, around: [2], data: lines.join(" "), weight: high / 2 },
    dash: [wide / 2, wide / 2],
    cap: "NONE",
  };
}
