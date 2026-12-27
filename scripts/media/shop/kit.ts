/**
 * What the goods of the template Shop are drawn with: paint in five tones, light from the upper left, no outlines.
 * Everything is measured in tenths of a centimetre, so a broom of 142 cm is 1420 high, and a drawing is as large
 * beside another one as the things are in life.
 */
import { clampChroma, converter, formatHex } from "culori";

export type Point = readonly [x: number, y: number];

/** One colour of paint, as it is in the light, in the shade and between. */
export interface Paint {
  bright: string;
  light: string;
  base: string;
  shade: string;
  deep: string;
}

const toOklch = converter("oklch");

/** Light is a little warmer than the colour, and shade a little colder. */
export function paint(color: string, contrast = 1): Paint {
  const { l, c, h = 70 } = toOklch(color) ?? { l: 0.5, c: 0, h: 70 };
  const tone = (by: number, turn: number) => {
    const light = Math.min(0.985, Math.max(0.12, l + by * contrast));
    const chroma = c * (by > 0 ? 0.9 : 1.02) + (c < 0.02 ? 0.006 : 0);
    return formatHex(clampChroma({ mode: "oklch", l: light, c: chroma, h: h + turn }, "oklch"));
  };
  return {
    bright: tone(0.13, 6),
    light: tone(0.06, 3),
    base: tone(0, 0),
    shade: tone(-0.09, -5),
    deep: tone(-0.19, -10),
  };
}

const short = (value: number) => String(Math.round(value * 10) / 10);
export const at = ([x, y]: Point) => `${short(x)} ${short(y)}`;

/** The same numbers each time, so that a drawing changes only when somebody changes it. */
export function dice(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 2 ** 32;
  };
}

export const mix = (from: number, to: number, part: number) => from + (to - from) * part;

/** A line through points, without corners. */
export function curve(points: readonly Point[], closed = false): string {
  const count = points.length;
  const near = (index: number): Point =>
    points[closed ? (index + count) % count : Math.min(count - 1, Math.max(0, index))] as Point;
  let path = `M${at(near(0))}`;
  for (let index = 0; index < (closed ? count : count - 1); index++) {
    const [a, b, c, d] = [near(index - 1), near(index), near(index + 1), near(index + 2)];
    const first: Point = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const second: Point = [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6];
    path += `C${at(first)} ${at(second)} ${at(c)}`;
  }
  return closed ? `${path}Z` : path;
}

/** A line through points, with its corners. */
export const straight = (points: readonly Point[], closed = true) =>
  `M${points.map(at).join("L")}${closed ? "Z" : ""}`;

type Look = Readonly<Record<string, string | number | undefined>>;
const written = (look: Look) =>
  Object.entries(look)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => ` ${name}="${typeof value === "number" ? short(value) : value}"`)
    .join("");

export const shape = (d: string, fill: string, look: Look = {}) =>
  `<path d="${d}" fill="${fill}"${written(look)}/>`;
export const line = (d: string, stroke: string, width: number, look: Look = {}) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${short(width)}"${written({ "stroke-linecap": "round", ...look })}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, look: Look = {}) =>
  `<ellipse cx="${short(x)}" cy="${short(y)}" rx="${short(rx)}" ry="${short(ry)}" fill="${fill}"${written(look)}/>`;
export const box = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  look: Look = {},
) =>
  `<rect x="${short(x)}" y="${short(y)}" width="${short(width)}" height="${short(height)}" fill="${fill}"${written(look)}/>`;
export const moved = (x: number, y: number, inside: string, turn = 0) =>
  `<g transform="translate(${at([x, y])})${turn ? ` rotate(${short(turn)})` : ""}">${inside}</g>`;

let clips = 0;
/** Only what lies inside a path. */
export function inside(path: string, content: string): string {
  clips += 1;
  const id = `c${clips}`;
  return `<clipPath id="${id}"><path d="${path}"/></clipPath><g clip-path="url(#${id})">${content}</g>`;
}
/** Begins the names of clips anew: each drawing is a file of its own. */
export const newDrawing = () => {
  clips = 0;
};

/** What was turned on a lathe, pressed or bent round: how wide it is at each height. */
export type Profile = readonly (readonly [y: number, radius: number])[];

export interface Round {
  /** A point of its front: `turn` goes from -1 at the left edge to 1 at the right one. */
  on: (turn: number, y: number) => Point;
  /** The part of the front between two such turns. */
  band: (from: number, to: number, top?: number, bottom?: number) => string;
  /** The opening at a height, or the lid. */
  ring: (y: number, grow?: number) => { rx: number; ry: number };
  radius: (y: number) => number;
}

/** A round thing seen a little from above by `tilt`. Corners of the profile stay corners. */
export function round(x: number, profile: Profile, tilt = 0): Round {
  const radius = (y: number) => {
    const after = profile.findIndex(([height]) => height >= y);
    if (after <= 0) return (after === 0 ? profile[0] : profile.at(-1))?.[1] ?? 0;
    const [y0, r0] = profile[after - 1] as Profile[number];
    const [y1, r1] = profile[after] as Profile[number];
    return y1 === y0 ? r1 : mix(r0, r1, (y - y0) / (y1 - y0));
  };
  const point = (turn: number, y: number, r: number): Point => [
    x + turn * r,
    y + tilt * r * Math.sqrt(Math.max(0, 1 - turn * turn)),
  ];
  const [first, last] = [profile[0]?.[0] ?? 0, profile.at(-1)?.[0] ?? 0];
  return {
    radius,
    on: (turn, y) => point(turn, y, radius(y)),
    ring: (y, grow = 0) => ({ rx: radius(y) + grow, ry: (radius(y) + grow) * tilt }),
    band: (from, to, top = first, bottom = last) => {
      const rows = [
        [top, radius(top)] as const,
        ...profile.filter(([y]) => y > top && y < bottom),
        [bottom, radius(bottom)] as const,
      ];
      const steps = tilt ? 8 : 1;
      // Closer to each other towards the edges, where the round turns away.
      const [start, end] = [Math.asin(from), Math.asin(to)];
      const across = Array.from({ length: steps + 1 }, (_, step) =>
        tilt ? Math.sin(mix(start, end, step / steps)) : mix(from, to, step / steps),
      );
      const [low, high] = [rows.at(-1), rows[0]] as [Profile[number], Profile[number]];
      return straight([
        ...rows.map(([y, r]) => point(from, y, r)),
        ...across.map((turn) => point(turn, low[0], low[1])),
        ...[...rows].reverse().map(([y, r]) => point(to, y, r)),
        ...[...across].reverse().map((turn) => point(turn, high[0], high[1])),
      ]);
    },
  };
}

/** Rounds off a profile: more heights between those given, on a soft line through them. */
export function soft(profile: Profile, steps = 6): Profile {
  const get = (index: number) =>
    profile[Math.min(profile.length - 1, Math.max(0, index))] as Profile[number];
  const all: (readonly [number, number])[] = [];
  for (let index = 0; index < profile.length - 1; index++) {
    const [a, b, c, d] = [get(index - 1), get(index), get(index + 1), get(index + 2)];
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const weave = (p: number, q: number, r: number, s: number) =>
        0.5 *
        (2 * q +
          (r - p) * t +
          (2 * p - 5 * q + 4 * r - s) * t * t +
          (3 * q - p - 3 * r + s) * t * t * t);
      all.push([mix(b[0], c[0], t), Math.max(0, weave(a[1], b[1], c[1], d[1]))]);
    }
  }
  return [...all, get(profile.length - 1)];
}

/** A round thing in its paint: a light edge, a bright one beside it, and the shade at the right. */
export function painted(thing: Round, tones: Paint, shine = true): string {
  return [
    shape(thing.band(-1, 1), tones.base),
    shape(thing.band(0.34, 1), tones.shade),
    shape(thing.band(0.82, 1), tones.deep, { opacity: 0.55 }),
    shape(thing.band(-0.86, -0.36), tones.light),
    shine ? shape(thing.band(-0.72, -0.56), tones.bright) : "",
  ].join("");
}

/** A handle of turned wood, with its grain. */
export function handle(x: number, profile: Profile, tones: Paint, seed: number, grain = 3): string {
  const thing = round(x, profile);
  const [top, bottom] = [profile[0]?.[0] ?? 0, profile.at(-1)?.[0] ?? 0];
  const chance = dice(seed);
  const strokes = Array.from({ length: grain }, () => {
    const turn = mix(-0.4, 0.75, chance());
    const from = mix(top, bottom, 0.04 + chance() * 0.6);
    const to = Math.min(bottom - 6, from + (bottom - top) * (0.12 + chance() * 0.22));
    return `M${at(thing.on(turn, from))}L${at(thing.on(turn + 0.06, to))}`;
  }).join("");
  return `${painted(thing, tones, false)}${line(strokes, tones.deep, 1.6, { opacity: 0.38 })}`;
}

export interface Tuft {
  /** Where the hairs are held, from left to right. */
  root: readonly [Point, Point];
  /** Where they end. */
  tip: readonly [Point, Point];
  tones: Paint;
  hairs: number;
  width: number;
  seed: number;
  /** How uneven the ends are. */
  ragged?: number;
  /** How far a hair bends to the side on its way. */
  bend?: number;
}

/** Bristles, straw, feathers: a dark ground, and hairs over it in each tone. */
export function tuft({
  root: [from, to],
  tip: [low, high],
  tones,
  hairs,
  width,
  seed,
  ragged = 0,
  bend = 0,
}: Tuft): string {
  const chance = dice(seed);
  const byTone: Record<"bright" | "light" | "base" | "shade" | "deep", string> = {
    deep: "",
    shade: "",
    base: "",
    light: "",
    bright: "",
  };
  for (let index = 0; index < hairs; index++) {
    const part = Math.min(1, Math.max(0, (index + chance()) / hairs));
    const start: Point = [mix(from[0], to[0], part), mix(from[1], to[1], part)];
    const away = part + (chance() - 0.5) * (2.6 / hairs);
    const less = chance() * ragged;
    const end: Point = [
      mix(low[0], high[0], away) - less * Math.sign(low[0] - from[0]) * 0.2,
      mix(low[1], high[1], away) - less,
    ];
    const middle: Point = [
      (start[0] + end[0]) / 2 + (part - 0.5) * bend + (chance() - 0.5) * width * 3,
      (start[1] + end[1]) / 2,
    ];
    const lit = part * 1.1 + (chance() - 0.5) * 0.75;
    const tone =
      lit < 0.12
        ? "bright"
        : lit < 0.36
          ? "light"
          : lit < 0.68
            ? "base"
            : lit < 0.95
              ? "shade"
              : "deep";
    byTone[tone] += `M${at(start)}Q${at(middle)} ${at(end)}`;
  }
  const inset = ragged * 0.55;
  return [
    shape(
      `M${at(from)}L${at(to)}Q${at([(to[0] + high[0]) / 2 + bend / 2, (to[1] + high[1]) / 2])} ${at([high[0], high[1] - inset])}L${at([low[0], low[1] - inset])}Q${at([(from[0] + low[0]) / 2 - bend / 2, (from[1] + low[1]) / 2])} ${at(from)}Z`,
      tones.shade,
    ),
    ...Object.entries(byTone).map(([tone, path]) =>
      path ? line(path, tones[tone as keyof Paint], width) : "",
    ),
  ].join("");
}

/** What is woven of rods, on a round thing: each row passes before every second upright, by turns. */
export function woven(
  thing: Round,
  { top, bottom, rows, uprights }: { top: number; bottom: number; rows: number; uprights: number },
  tones: Paint,
  seed: number,
): string {
  const chance = dice(seed);
  const high = (bottom - top) / rows;
  const strokes: Record<"bright" | "light" | "base" | "shade", string> = {
    shade: "",
    base: "",
    light: "",
    bright: "",
  };
  for (let row = 0; row < rows; row++) {
    const y = top + (row + 0.5) * high;
    for (let column = -1; column < uprights; column++) {
      if ((row + column) % 2) continue;
      // The uprights stand at equal distances around it, so they come closer to each other at the edges.
      const turn = (step: number) =>
        Math.sin((Math.min(1, Math.max(0, step / uprights)) - 0.5) * Math.PI);
      const [a, b] = [turn(column + 0.06), turn(column + 1.94)];
      if (b - a < 0.02) continue;
      const middle = (a + b) / 2;
      const [p, m, q] = [thing.on(a, y), thing.on(middle, y), thing.on(b, y)];
      const lit = middle + (chance() - 0.5) * 0.5;
      const tone = lit < -0.5 ? "bright" : lit < 0 ? "light" : lit < 0.55 ? "base" : "shade";
      strokes[tone] +=
        `M${at(p)}Q${at([m[0], 2 * m[1] - (p[1] + q[1]) / 2 + high * 0.12])} ${at(q)}`;
    }
  }
  return [
    shape(thing.band(-1, 1, top, bottom), tones.deep),
    ...Object.entries(strokes).map(([tone, path]) =>
      path ? line(path, tones[tone as keyof Paint], high * 0.86) : "",
    ),
    shape(thing.band(0.55, 1, top, bottom), tones.deep, { opacity: 0.28 }),
  ].join("");
}

/** A rope or a plait along a line: slanting strands from one end to the other. */
export function plait(
  points: readonly Point[],
  width: number,
  tones: Paint,
  strand = width * 0.8,
): string {
  const along: Point[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const [a, b] = [points[index] as Point, points[index + 1] as Point];
    const count = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / strand));
    for (let step = 0; step < count; step++)
      along.push([mix(a[0], b[0], step / count), mix(a[1], b[1], step / count)]);
  }
  along.push(points.at(-1) as Point);
  let strands = "";
  for (let index = 0; index < along.length - 1; index++) {
    const [a, b] = [along[index] as Point, along[index + 1] as Point];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
    const half = width * 0.36;
    strands += `M${at([a[0] + nx * half, a[1] + ny * half])}L${at([b[0] - nx * half, b[1] - ny * half])}`;
  }
  const path = straight(points, false);
  return `${line(path, tones.shade, width, { "stroke-linejoin": "round" })}${line(strands, tones.light, width * 0.34)}`;
}

/** An arc of a circle or an oval as points: 0 is right, a quarter is below. */
export const arc = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  steps = 24,
): Point[] =>
  Array.from({ length: steps + 1 }, (_, step) => {
    const angle = mix(from, to, step / steps) * Math.PI * 2;
    return [x + Math.cos(angle) * rx, y + Math.sin(angle) * ry];
  });
