import type { CSSProperties } from "react";
import { colorOf } from "../../lib/chart-utils.js";

/**
 * One tile of each fill in CSS pixels, in the order and with the measures of the HTML fills in chart-marks, so that a
 * slice and its swatch in the legend look the same.
 */
const tiles: readonly {
  size: number;
  turn: number;
  lines?: string | undefined;
  width?: number | undefined;
  dot?: number | undefined;
  tint?: true | undefined;
}[] = [
  // Solid. A larger tile has fewer seams.
  { size: 60, turn: 0 },
  // The colour at 30%, which its outline carries. Forced colours have no tints, so there it is hollow.
  { size: 60, turn: 0, tint: true },
  { size: 6, turn: 45, lines: "M1 0V6", width: 2 },
  { size: 5, turn: 0, dot: 1.25 },
  { size: 6, turn: 45, lines: "M0.5 0V6M0 0.5H6", width: 1 },
  { size: 6, turn: 0, lines: "M0 1H6", width: 2 },
  { size: 6, turn: 0, lines: "M1 0V6", width: 2 },
  { size: 6, turn: -45, lines: "M1 0V6", width: 2 },
];

/** The fill at an index. As in chart-marks, the ninth part has the first one's colour with the next fill. */
const kindOf = (index: number) => (index + Math.floor(index / tiles.length)) % tiles.length;

/** The caller's `useId`, without what breaks inside `url(#…)`: React 18 writes colons, which Safari doesn't take there. */
const patternId = (id: string, index: number | "none") =>
  `${id.replace(/[^\w-]/g, "_")}-pattern-${index}`;

/** The fill of the part at `index`, as a value for `fill`. A `PatternDefs` with the same id draws it. */
export function patternFill(id: string, index: number): string {
  return `url(#${patternId(id, index)})`;
}

const outline = "[stroke-width:1.5] [vector-effect:non-scaling-stroke]";

/** What a mark in the drawing takes, by whether patterns are asked for and whether its own fill is solid. */
const markClasses = {
  plain:
    "fill-(--chart-color) forced-colors:fill-(--chart-pattern) forced-colors:stroke-[CanvasText]",
  plainSolid:
    "fill-(--chart-color) forced-colors:fill-[CanvasText] forced-colors:stroke-[CanvasText]",
  patterned: "fill-(--chart-pattern) stroke-(--chart-color) forced-colors:stroke-[CanvasText]",
  patternedSolid:
    "fill-(--chart-color) stroke-(--chart-color) forced-colors:fill-[CanvasText] forced-colors:stroke-[CanvasText]",
} as const;

export interface PatternMark {
  /** The id of the chart's `PatternDefs`. */
  id: string;
  /** The part's place among all parts, never among those on show, so that it keeps its look. */
  index: number;
  color: string;
  /** Whether parts differ by pattern in normal colours too. In forced colours they always do. */
  patterns: boolean;
}

/**
 * The class and the style of an SVG mark: its colour, or its pattern with an outline of 1.5px in its colour. Half of the
 * outline lies outside the mark, so neighbours need a gap of 2px.
 */
export function patternMark({ id, index, color, patterns }: PatternMark): {
  className: string;
  style: CSSProperties;
} {
  const solid = kindOf(index) === 0;
  const classes = patterns
    ? markClasses[solid ? "patternedSolid" : "patterned"]
    : markClasses[solid ? "plainSolid" : "plain"];
  return {
    className: `${classes} ${outline}`,
    // The colour after the pattern is for a page that lost the defs.
    style: {
      ...colorOf(color),
      ...(solid ? {} : { "--chart-pattern": `${patternFill(id, index)} ${color}` }),
    } as CSSProperties,
  };
}

/**
 * The class and the style of an SVG mark without a value: hatched like `noValueFill` in chart-color-scale, which is for
 * HTML and for the legend. It needs a `PatternDefs` with the same id and `noValue`.
 */
export function noValueMark(id: string): { className: string; style: CSSProperties } {
  return {
    className: "fill-(--chart-pattern)",
    style: {
      "--chart-pattern": `url(#${patternId(id, "none")}) var(--card, Canvas)`,
    } as CSSProperties,
  };
}

/**
 * The patterns of a drawing, one for each colour, for `patternMark` and `patternFill`. It stands inside the svg, and is
 * needed without patterns too: forced colours take them.
 */
export function PatternDefs({
  id,
  colors = [],
  noValue = false,
  pixel = 1,
}: {
  /** From the chart's `useId`. */
  id: string;
  /** The parts' colours, in order. Default none, for a chart that has a colour scale. */
  colors?: readonly string[] | undefined;
  /** Whether to draw the hatch for `noValueMark` too. Default false. */
  noValue?: boolean | undefined;
  /**
   * How long a CSS pixel is in the units of the drawing, such as 0.5 for a viewBox of 100 shown at 200px; two numbers,
   * across and down, where it is stretched. It keeps the stripes the size of the legend's. Default 1.
   */
  pixel?: number | readonly [number, number] | undefined;
}) {
  const [across, down] = typeof pixel === "number" ? [pixel, pixel] : pixel;
  const transform = (turn: number) => `scale(${across} ${down}) rotate(${turn})`;
  return (
    <defs>
      {colors.map((color, index) => {
        const { size, turn, lines, width, dot, tint } = tiles[
          kindOf(index)
        ] as (typeof tiles)[number];
        const solid = !(lines || dot || tint);
        return (
          <pattern
            // biome-ignore lint/suspicious/noArrayIndexKey: a part is its place, and two may share a colour
            key={index}
            id={patternId(id, index)}
            patternUnits="userSpaceOnUse"
            width={size}
            height={size}
            patternTransform={transform(turn)}
            style={colorOf(color)}
          >
            <rect
              data-slot="chart-pattern-ground"
              width={size}
              height={size}
              className={
                solid
                  ? "fill-(--chart-color) forced-colors:fill-[CanvasText]"
                  : "fill-card forced-colors:fill-[Canvas]"
              }
            />
            {tint ? (
              <rect
                data-slot="chart-pattern-tint"
                width={size}
                height={size}
                fillOpacity={0.3}
                className="fill-(--chart-color) forced-colors:fill-none"
              />
            ) : null}
            {dot ? (
              <circle
                data-slot="chart-pattern-dot"
                cx={size / 2}
                cy={size / 2}
                r={dot}
                className="fill-(--chart-color) forced-colors:fill-[CanvasText]"
              />
            ) : null}
            {lines ? (
              <path
                data-slot="chart-pattern-lines"
                d={lines}
                strokeWidth={width}
                className="stroke-(--chart-color) forced-colors:stroke-[CanvasText]"
              />
            ) : null}
          </pattern>
        );
      })}
      {noValue ? (
        <pattern
          id={patternId(id, "none")}
          patternUnits="userSpaceOnUse"
          width={5}
          height={5}
          patternTransform={transform(45)}
        >
          <rect
            data-slot="chart-pattern-ground"
            width={5}
            height={5}
            className="fill-card forced-colors:fill-[Canvas]"
          />
          <path
            data-slot="chart-pattern-lines"
            d="M0.5 0V5"
            strokeWidth={1}
            className="stroke-muted-foreground/45 forced-colors:stroke-[CanvasText]"
          />
        </pattern>
      ) : null}
    </defs>
  );
}
