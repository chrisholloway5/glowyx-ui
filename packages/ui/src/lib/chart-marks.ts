import { barFills, chartColors, lineDashes } from "./chart-utils.js";

/** The shapes of a point, in the order the series take them. */
export type PointShape =
  "circle" | "square" | "triangle" | "diamond" | "cross" | "ring" | "plus" | "star";

/** What a value means: more, less, no change, or a sum of the others. */
export type ChartTone = "up" | "down" | "neutral" | "total";

/** How a mark is filled. */
export interface FillStyle {
  /** A CSS colour. Give it to the mark with `colorOf`: the fills read it as --chart-color. */
  color: string;
  /** Classes for a bar, a cell or a swatch, with an edge where the fill needs one. */
  fill: string;
  /** The same fill without its edge, for a box that `areaPolygon` cuts to shape. */
  areaFill: string;
}

/** What tells one series from the others, in the plot, the legend and the tooltip alike. */
export interface SeriesStyle extends FillStyle {
  /** A stroke-dasharray, "" for a solid line. */
  dash: string;
  /** The stroke-linecap that belongs to `dash`: dots are round. */
  cap: "butt" | "round";
  /** Its path is in `pointShapes`. */
  shape: PointShape;
}

/** An app may lack the last three tokens, so their fallbacks have 3:1 on the theme's light and dark surfaces alike. */
const colors = [
  ...chartColors,
  "var(--chart-6, oklch(0.56 0.15 5))",
  "var(--chart-7, oklch(0.585 0.132 160))",
  "var(--chart-8, oklch(0.62 0.17 300))",
];

const dashes = [...lineDashes, "6 2 2 2 2 2", "1 5", "10 2 4 2"];
/** The dashes that are dots. */
const dotted = [2, 6];

/** barFills, then: dots, cross-hatching, level stripes, upright stripes, and stripes that lean the other way. */
const fills = [
  barFills[0],
  barFills[1],
  // Bar Chart adds this edge itself. Without it the stripes stand in a frame of the series' colour.
  `${barFills[2]} forced-colors:border-[CanvasText]`,
  "border-[1.5px] border-(--chart-color) bg-card bg-[radial-gradient(circle,var(--chart-color)_1.25px,transparent_1.5px)] bg-size-[5px_5px] forced-colors:forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:bg-[radial-gradient(circle,CanvasText_1.25px,transparent_1.5px)]",
  "border-[1.5px] border-(--chart-color) bg-card bg-[repeating-linear-gradient(45deg,var(--chart-color)_0_1px,transparent_1px_6px),repeating-linear-gradient(135deg,var(--chart-color)_0_1px,transparent_1px_6px)] forced-colors:forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(45deg,CanvasText_0_1px,transparent_1px_6px),repeating-linear-gradient(135deg,CanvasText_0_1px,transparent_1px_6px)]",
  "border-[1.5px] border-(--chart-color) bg-card bg-[repeating-linear-gradient(0deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(0deg,CanvasText_0_2px,transparent_2px_6px)]",
  "border-[1.5px] border-(--chart-color) bg-card bg-[repeating-linear-gradient(90deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(90deg,CanvasText_0_2px,transparent_2px_6px)]",
  "border-[1.5px] border-(--chart-color) bg-card bg-[repeating-linear-gradient(45deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(45deg,CanvasText_0_2px,transparent_2px_6px)]",
];

/**
 * The eight fills as whole class strings without an edge, for areas: a box as large as the plot, cut to shape by
 * `areaPolygon`, would show pieces of its border where the shape touches the box. The line on top is the edge.
 */
export const areaFills: readonly string[] = [
  "bg-(--chart-color) forced-colors:bg-[CanvasText]",
  "bg-card bg-[linear-gradient(color-mix(in_oklch,var(--chart-color)_30%,transparent)_0_0)]",
  "bg-card bg-[repeating-linear-gradient(135deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(135deg,CanvasText_0_2px,transparent_2px_6px)]",
  "bg-card bg-[radial-gradient(circle,var(--chart-color)_1.25px,transparent_1.5px)] bg-size-[5px_5px] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[radial-gradient(circle,CanvasText_1.25px,transparent_1.5px)]",
  "bg-card bg-[repeating-linear-gradient(45deg,var(--chart-color)_0_1px,transparent_1px_6px),repeating-linear-gradient(135deg,var(--chart-color)_0_1px,transparent_1px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(45deg,CanvasText_0_1px,transparent_1px_6px),repeating-linear-gradient(135deg,CanvasText_0_1px,transparent_1px_6px)]",
  "bg-card bg-[repeating-linear-gradient(0deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(0deg,CanvasText_0_2px,transparent_2px_6px)]",
  "bg-card bg-[repeating-linear-gradient(90deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(90deg,CanvasText_0_2px,transparent_2px_6px)]",
  "bg-card bg-[repeating-linear-gradient(45deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(45deg,CanvasText_0_2px,transparent_2px_6px)]",
];

/** Each shape as an SVG path in a 10 by 10 box, to be filled. Its value is at the middle, and all look about as large. */
export const pointShapes: Readonly<Record<PointShape, string>> = {
  circle: "M5 1a4 4 0 1 1 0 8a4 4 0 1 1 0-8Z",
  square: "M1.5 1.5L8.5 1.5L8.5 8.5L1.5 8.5Z",
  triangle: "M5 0L9.8 7.5L0.2 7.5Z",
  diamond: "M5 0L10 5L5 10L0 5Z",
  cross:
    "M2.5 0.4L5 2.9L7.5 0.4L9.6 2.5L7.1 5L9.6 7.5L7.5 9.6L5 7.1L2.5 9.6L0.4 7.5L2.9 5L0.4 2.5Z",
  // The hole runs the other way round, so it stays open whatever the fill rule.
  ring: "M5 0.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9ZM5 2.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5Z",
  plus: "M3.5 0L6.5 0L6.5 3.5L10 3.5L10 6.5L6.5 6.5L6.5 10L3.5 10L3.5 6.5L0 6.5L0 3.5L3.5 3.5Z",
  star: "M5 0L6.41 3.06L9.76 3.45L7.28 5.74L7.94 9.05L5 7.4L2.06 9.05L2.72 5.74L0.24 3.45L3.59 3.06Z",
};

const shapes = Object.keys(pointShapes) as PointShape[];

/**
 * The look of the series at `index`: its place in the chart's `series`, never among those shown, so that a line keeps its
 * colour when its neighbour is hidden. Eight series share nothing. The ninth has the first one's colour with the next
 * dash, fill and shape.
 */
export function seriesStyle(index: number, color?: string | undefined): SeriesStyle {
  const place = Number.isInteger(index) && index > 0 ? index : 0;
  const next = (place + Math.floor(place / 8)) % 8;
  return {
    color: color ?? (colors[place % 8] as string),
    dash: dashes[next] as string,
    cap: dotted.includes(next) ? "round" : "butt",
    fill: fills[next] as string,
    areaFill: areaFills[next] as string,
    shape: shapes[next] as PointShape,
  };
}

const tones: Readonly<Record<ChartTone, FillStyle>> = {
  up: {
    color: "var(--chart-up, var(--success, oklch(0.55 0.13 150)))",
    fill: barFills[1],
    areaFill: areaFills[1] as string,
  },
  down: {
    color: "var(--chart-down, var(--destructive, oklch(0.58 0.2 27)))",
    fill: barFills[0],
    areaFill: areaFills[0] as string,
  },
  neutral: {
    color: "var(--chart-neutral, var(--muted-foreground, oklch(0.57 0.02 265)))",
    fill: fills[3] as string,
    areaFill: areaFills[3] as string,
  },
  total: {
    color: "color-mix(in oklch, var(--foreground, currentColor) 80%, var(--card, Canvas))",
    // Its thicker edge is what forced colours leave to tell it from "up".
    fill: "border-[3px] border-(--chart-color) bg-card forced-colors:border-[3px]",
    areaFill: areaFills[5] as string,
  },
};

/** Full colour, then lighter and lighter, in percent of the colour. */
const shades = [100, 75, 52, 34, 20] as const;

export interface ChartShade {
  /** A CSS colour for the mark. */
  fill: string;
  /** Black or white, whichever reads on it, with 4.5:1 at least. */
  text: string;
}

/**
 * A tint of a series' colour that keeps its hue, for the inner parts of a branch: `level` 0 is the colour itself, and each
 * further one lies nearer to the card, down to 4. Mixed in oklab, because a mix in oklch goes round the hues of the two
 * and turns blue on white into purple.
 */
export function shadeOf(color: string, level: number): ChartShade {
  const share = shades[Math.min(shades.length - 1, Math.max(0, Math.round(level) || 0))] as number;
  const fill =
    share === 100 ? color : `color-mix(in oklab, ${color} ${share}%, var(--card, Canvas))`;
  // Its luminance decides: up to 0.179 white has the better contrast, and above it black.
  const channel = (white: number) => `clamp(0, (0.179 - y) * 9999, ${white})`;
  return {
    fill,
    text: `color(from ${fill} xyz-d65 ${channel(0.9505)} ${channel(1)} ${channel(1.089)})`,
  };
}

/**
 * The look of a value that means something: "up" is tinted and "down" solid, so they differ without colour, too. A theme
 * for markets where red means up swaps --chart-up and --chart-down.
 */
export function toneStyle(tone: ChartTone): FillStyle {
  return tones[tone];
}
