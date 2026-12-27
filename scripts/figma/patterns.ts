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

function pathOf(shape: readonly Spot[]): string | undefined {
  const [start, ...rest] = shape
    .map(([x, y]) => `${short(x)} ${short(y)}`)
    .filter((point, at, points) => point !== points.at(at - 1));
  // Two corners alone are a line without a width, just at the edge.
  if (new Set([start, ...rest]).size < 3) return undefined;
  return `M ${start} ${rest.map((point) => `L ${point}`).join(" ")} Z`;
}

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
      const path = pathOf(shape);
      if (path) shapes.push(path);
    }
    found.push({ colour: index, data: shapes.join(" ") });
  }
  return found;
}

/**
 * A straight gradient that lies in a box again and again, from the corner of the first: a shape for each
 * stretch of one colour, for each of its colours. Nothing where one turns into the next.
 */
export function tilesOf(
  { kind, repeats, at, colours, from, to }: CssGradient,
  [x, y, wide, high]: Rect,
  [width, height]: Spot,
): Stripes[] | undefined {
  if (kind !== "linear" || repeats || wide <= 0 || high <= 0) return undefined;
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = dx * dx + dy * dy || 1;
  // Where the colours don't change along a side, all tiles beside one another are one.
  const starts = (corner: number, step: number, whole: number, changes: boolean) => {
    if (!changes) return [[0, whole] as const];
    const first = (((corner % step) + step) % step) - step;
    return Array.from(
      { length: Math.ceil((whole - first) / step) },
      (_, turn) => [first + turn * step, step] as const,
    );
  };
  const columns = starts(x, wide, width, Math.abs(dx) > 0.01);
  const rows = starts(y, high, height, Math.abs(dy) > 0.01);
  if (columns.length * rows.length * at.length > MOST) return undefined;
  const places = [0, ...at, 1];
  const found = places.slice(1).flatMap((ends, index): Stripes[] | undefined => {
    const begins = places[index] ?? 0;
    // Before the first of its colours and after the last there is no other.
    const [before, after] = [Math.max(0, index - 1), Math.min(index, colours.length - 1)];
    if (ends - begins < 1e-6) return [];
    if (colours[before] !== colours[after]) return undefined;
    const shapes = columns.flatMap(([left, across]) =>
      rows.flatMap(([top, down]) => {
        const share = ([px, py]: Spot) =>
          ((px - (dx ? left : 0) - from[0]) * dx + (py - (dy ? top : 0) - from[1]) * dy) / long;
        const [l, t] = [Math.max(0, left), Math.max(0, top)];
        const [r, b] = [Math.min(width, left + across), Math.min(height, top + down)];
        if (r - l < 1e-3 || b - t < 1e-3) return [];
        const corners: Spot[] = [
          [l, t] as const,
          [r, t] as const,
          [r, b] as const,
          [l, b] as const,
        ];
        const shape = half(
          half(corners, (point) => share(point) - begins),
          (point) => ends - share(point),
        );
        const path = pathOf(shape);
        return path ? [path] : [];
      }),
    );
    return [{ colour: before, data: shapes.join(" ") }];
  });
  return found.includes(undefined) ? undefined : (found as Stripes[]);
}

/** As much of a turn as a sheet takes to smooth an edge between two colours. */
const EDGE = 1.5 / 360;

/**
 * Colours round a point that lie in a box again and again, from the corner of the first: a shape for each
 * stretch of one colour, such as the teeth of a torn edge. Nothing where one turns into the next.
 */
export function wedgesOf(
  { kind, repeats, at, colours, from, to }: CssGradient,
  [x, y, wide, high]: Rect,
  [width, height]: Spot,
): Stripes[] | undefined {
  if (kind !== "angular" || repeats || wide <= 0 || high <= 0) return undefined;
  const count = Math.ceil(width / wide + 1) * Math.ceil(height / high + 1);
  if (count * at.length > MOST) return undefined;
  const places = [0, ...at, 1];
  const stretches: { colour: number; begins: number; ends: number }[] = [];
  for (const [index, ends] of places.slice(1).entries()) {
    const begins = places[index] ?? 0;
    const [before, after] = [Math.max(0, index - 1), Math.min(index, colours.length - 1)];
    if (colours[before] === colours[after]) stretches.push({ colour: before, begins, ends });
    else if (ends - begins > EDGE) return undefined;
    else {
      const middle = (begins + ends) / 2;
      stretches.push({ colour: before, begins, ends: middle });
      stretches.push({ colour: after, begins: middle, ends });
    }
  }
  const first = Math.atan2(to[1] - from[1], to[0] - from[0]);
  /** Whether a point lies further round than a share of the turn. */
  const past =
    (share: number, [px, py]: Spot) =>
    ([ax, ay]: Spot) => {
      const angle = first + share * 2 * Math.PI;
      return Math.cos(angle) * (ay - py) - Math.sin(angle) * (ax - px);
    };
  const starts = (corner: number, step: number, whole: number) => {
    const begins = (((corner % step) + step) % step) - step;
    return Array.from(
      { length: Math.ceil((whole - begins) / step) },
      (_, turn) => begins + turn * step,
    );
  };
  const tiles = starts(x, wide, width).flatMap((left) =>
    starts(y, high, height).map((top) => [left, top] as const),
  );
  const shapes = stretches.flatMap(({ colour, begins, ends }) => {
    if (ends - begins < 1e-6) return [];
    // Two sides cut out a wedge of half a turn at most.
    const parts = Math.ceil((ends - begins) / 0.45);
    const step = (ends - begins) / parts;
    return tiles.flatMap(([left, top]) => {
      const middle: Spot = [left + from[0], top + from[1]];
      const [l, t] = [Math.max(0, left), Math.max(0, top)];
      const [r, b] = [Math.min(width, left + wide), Math.min(height, top + high)];
      const corners: Spot[] = [[l, t] as const, [r, t] as const, [r, b] as const, [l, b] as const];
      return Array.from({ length: parts }, (_, part) => {
        const isBefore = past(begins + (part + 1) * step, middle);
        const wedge = half(corners, past(begins + part * step, middle));
        return { colour, path: pathOf(half(wedge, (point) => -isBefore(point))) };
      });
    });
  });
  // One shape for each colour, or a hair would be seen where two of one colour meet.
  const kinds = new Set(shapes.map(({ colour }) => colours.indexOf(colours[colour] ?? "")));
  return [...kinds].flatMap((colour) => {
    const own = shapes.filter((shape) => colours[shape.colour] === colours[colour]);
    const data = own.flatMap(({ path }) => path ?? []).join(" ");
    return data ? [{ colour, data }] : [];
  });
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
