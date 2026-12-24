import { type Point, round } from "./chart-utils.js";

// How a Horizon Chart folds its rows. The value range is cut into bands of one height, and each band is drawn over the
// ones below it, in a stronger colour. A row is one shape, drawn once for each band and moved by the height of the row.

/** What a layer looks like once those below it shine through, in percent of the colour: the weakest first. */
const strengths = { 2: [35, 90], 3: [25, 55, 90], 4: [20, 42, 66, 92] } as const;
export type HorizonBands = keyof typeof strengths;

const mixed = (color: string, share: number) =>
  `color-mix(in oklab, ${color} ${round(share)}%, transparent)`;

/** The colour of a band as the reader sees it, for the key. `band` counts from 0. */
export const bandColor = (color: string, band: number, bands: HorizonBands): string =>
  mixed(color, strengths[bands][band] ?? 100);

/** Round widths of a band. More than an axis has, or three bands would often leave the third one empty. */
const ROUND = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** The least round width with which `bands` of them reach as far as `reach`. */
export function bandWidth(reach: number, bands: number): number {
  const raw = reach / bands;
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const size = ROUND.find((step) => step * unit >= raw * (1 - 1e-9)) ?? 10;
  return Number((size * unit).toPrecision(12));
}

/** The lowest and the highest of a row's values. Without any, `low` is above `high`. */
export function reachOf(values: readonly (number | null)[]): { low: number; high: number } {
  let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (const value of values) {
    if (value === null) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return { low, high };
}

/** A value's place above the middle, in bands. Null for a gap. */
export interface FoldedPoint {
  x: number;
  y: number | null;
}

/** The pieces between the gaps. One value by itself gets a width, or nobody would see it. */
export function pieces(points: readonly FoldedPoint[]): Point[][] {
  const list: Point[][] = [];
  let open: Point[] | null = null;
  for (const { x, y } of points) {
    if (y === null || !Number.isFinite(x) || !Number.isFinite(y)) open = null;
    else if (open) open.push({ x, y });
    else {
      open = [{ x, y }];
      list.push(open);
    }
  }
  const half = points.length === 1 ? 4 : 0.25;
  return list.map((piece) => {
    const [{ x, y }] = piece as [Point];
    return piece.length > 1
      ? piece
      : [
          { x: x - half, y },
          { x: x + half, y },
        ];
  });
}

/**
 * The shape of a row in a drawing of 100 by 100: one band is as high as the row, the middle lies at its lower edge, and
 * what is more goes on above it.
 */
export const foldedShape = (list: readonly (readonly Point[])[]): string =>
  list
    .map((piece) => {
      const [first, last] = [piece[0] as Point, piece[piece.length - 1] as Point];
      const edge = piece.map(({ x, y }) => `L${round(x)} ${round(100 - y * 100)}`).join("");
      return `M${round(first.x)} 100${edge}L${round(last.x)} 100Z`;
    })
    .join("");

/** Where a row has values, as a `clip-path` for its hairline. */
export const knownShape = (list: readonly (readonly Point[])[]): string =>
  `polygon(${list
    .map((piece) => {
      const from = round((piece[0] as Point).x);
      const to = round((piece[piece.length - 1] as Point).x);
      return `${from}% 100%,${from}% 0%,${to}% 0%,${to}% 100%`;
    })
    .join(",")})`;

export interface FoldedLayer {
  /** What brings the band into the row, as an SVG `transform` of the shape. */
  transform: string;
  /** Its own share of the colour. With the layers under it, it makes the band's strength. */
  color: string;
}

/**
 * The layers of one side of the middle, the weakest first, and only those that `reach` comes to. `reach` is the row's
 * furthest value on that side, in bands. "mirror" turns what lies below the middle over, so that it goes up, and "offset"
 * hangs it from the row's upper edge.
 */
export function foldedLayers(
  color: string,
  reach: number,
  bands: HorizonBands,
  side: "above" | "mirror" | "offset",
): FoldedLayer[] {
  const count = Math.min(bands, Math.max(0, Math.ceil(reach - 1e-9))) || 0;
  return strengths[bands].slice(0, count).map((share, band) => {
    const under = band > 0 ? (strengths[bands][band - 1] as number) : 0;
    return {
      transform: {
        above: `translate(0 ${band * 100})`,
        mirror: `matrix(1 0 0 -1 0 ${200 + band * 100})`,
        offset: `translate(0 ${-100 - band * 100})`,
      }[side],
      color: mixed(color, ((share - under) / (100 - under)) * 100),
    };
  });
}
