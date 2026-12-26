/** What the pictures of the template Portfolio are drawn with: walls, sheets of paper, books and light. */
import { seeded } from "../../../packages/ui/src/lib/seeded-random.ts";

/** A picture as a page of the browser, 1680 px wide. */
export interface Scene {
  height: number;
  html: string;
}

export const WIDTH = 1680;

export const scene = (height: number, html: string): Scene => ({ height, html });

/** Numbers from 0 to 1 that look thrown and are the same every time. */
export const dice = (seed: string): (() => number) =>
  seeded([...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) | 0, 7));

export const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i);
export const round = (value: number): number => Math.round(value * 10) / 10;
export const point = (x: number, y: number): string => `${round(x)} ${round(y)}`;

/** The letters, by what they are set in. */
export const archivo = (size: number, weight = 600, width = 100): string =>
  `font-family:Archivo;font-size:${size}px;font-weight:${weight};font-stretch:${width}%`;
export const fraunces = (size: number, weight = 400, more = ""): string =>
  `font-family:Fraunces;font-size:${size}px;font-weight:${weight};${more}`;
export const mono = (size: number): string => `font-family:'Space Mono';font-size:${size}px`;

/** A box at a place. */
export const at = (
  x: number,
  y: number,
  width: number,
  height: number,
  style: string,
  inside = "",
): string =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;${style}">${inside}</div>`;

/** A drawing that fills its box. */
export const drawing = (width: number, height: number, inside: string, style = ""): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" style="display:block;width:100%;height:100%;${style}">${inside}</svg>`;

let filters = 0;

/** The skin of a surface, as light from the side shows it. `scale` is how fine its grain is. */
export function skin(
  scale: number,
  strength: number,
  { seed = 4, depth = 2, octaves = 4 } = {},
): string {
  const id = `skin-${filters++}`;
  return `<svg style="position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;opacity:${strength}">
<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${scale}" numOctaves="${octaves}" seed="${seed}" stitchTiles="noStitch"/>
<feDiffuseLighting lighting-color="#fff" surfaceScale="${depth}" diffuseConstant="1.25"><feDistantLight azimuth="225" elevation="55"/></feDiffuseLighting>
</filter><rect width="100%" height="100%" filter="url(#${id})"/></svg>`;
}

/** Daylight from the upper left, which runs out towards the other corner. */
export const daylight = (light = 0.5, shade = 0.35): string =>
  `<div style="position:absolute;inset:0;background:radial-gradient(120% 120% at 18% 0%,rgba(255,250,235,${light}),transparent 55%),radial-gradient(130% 130% at 0% 0%,transparent 55%,rgba(20,16,30,${shade}));pointer-events:none"></div>`;

/** The light of a window with bars, which falls across a wall. */
export function windowLight(x: number, y: number, size: number, strength = 0.5): string {
  const panes = range(6)
    .map((i) =>
      at(
        (i % 2) * size * 0.54,
        Math.floor(i / 2) * size * 0.54,
        size * 0.5,
        size * 0.5,
        "background:#fff6df",
      ),
    )
    .join("");
  return `<div style="position:absolute;left:${x}px;top:${y}px;transform:skewY(-16deg) rotate(8deg);filter:blur(11px);mix-blend-mode:soft-light;opacity:${strength}">${panes}</div>`;
}

/** The shadow of leaves that stand outside the picture. */
export function leafShadow(seed: string, count: number, strength = 0.22): string {
  const next = dice(seed);
  const leaves = range(count)
    .map(() => {
      const [x, y, turn, long] = [
        WIDTH * (0.45 + next() * 0.62),
        next() * next() * 760 - 90,
        next() * 180,
        70 + next() * 90,
      ];
      return `<ellipse cx="0" cy="0" rx="${round(long)}" ry="${round(long * 0.24)}" transform="translate(${point(x, y)}) rotate(${round(turn)})"/>`;
    })
    .join("");
  return `<svg style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:blur(9px);mix-blend-mode:multiply;opacity:${strength}" fill="#1b2233">${leaves}</svg>`;
}

/** A sheet of paper on something: a poster on a wall, a map on a table. */
export function sheet(
  x: number,
  y: number,
  width: number,
  height: number,
  inside: string,
  { turn = 0, lift = 1, paper = "#fff" } = {},
): string {
  const shadow = [
    "0 0 1px rgba(20,16,30,.35)",
    `${2 * lift}px ${3 * lift}px ${4 * lift}px rgba(20,16,30,.22)`,
    `${10 * lift}px ${16 * lift}px ${26 * lift}px rgba(20,16,30,.24)`,
  ].join(",");
  return at(
    x,
    y,
    width,
    height,
    `background:${paper};box-shadow:${shadow};transform:rotate(${turn}deg);overflow:hidden`,
    `${inside}<div style="position:absolute;inset:0;background:linear-gradient(125deg,rgba(255,255,255,.16),transparent 38%,rgba(20,16,30,.08))"></div>`,
  );
}

/** A picture that lies on a plain ground, its shadow and all. */
export const ground = (color: string, inside: string): string =>
  `<div style="position:absolute;inset:0;background:${color};overflow:hidden">${inside}</div>`;

/** A line of letters in a drawing. */
export const line = (
  x: number,
  y: number,
  style: string,
  fill: string,
  words: string,
  more = "",
): string => `<text x="${x}" y="${y}" style="${style}" fill="${fill}" ${more}>${words}</text>`;

/** A smooth closed line through points around a middle, as an island or a loaf has it. */
export function blob(
  seed: string,
  x: number,
  y: number,
  radius: number,
  { uneven = 0.25, points = 9, flat = 1 } = {},
): string {
  const next = dice(seed);
  const around = range(points).map((i) => {
    const turn = (i / points) * 2 * Math.PI;
    const far = radius * (1 - uneven / 2 + next() * uneven);
    return [x + Math.cos(turn) * far, y + Math.sin(turn) * far * flat] as const;
  });
  const near = (i: number) => around[(i + points) % points] ?? ([x, y] as const);
  const curves = range(points).map((i) => {
    const [a, b, c, d] = [near(i - 1), near(i), near(i + 1), near(i + 2)];
    const from = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6] as const;
    const to = [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6] as const;
    return `C${point(...from)} ${point(...to)} ${point(...c)}`;
  });
  return `M${point(...near(0))}${curves.join("")}Z`;
}
