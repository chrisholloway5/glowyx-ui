import { cn } from "cn";
import { type CSSProperties, forwardRef } from "react";
import { type LoaderOwnProps, loaderFill, useLoader } from "../../hooks/use-loader.js";
import type { PartProps } from "../../hooks/use-part.js";

export interface GridLoaderOwnProps extends Omit<LoaderOwnProps, "size"> {
  /**
   * The order in which the squares light up. `shuffle` is the odd one: three squares slide round the
   * empty place of a grid of 2 by 2. Default `"diagonal"`.
   */
  pattern?: "diagonal" | "spiral" | "center" | "rows" | "snake" | "shuffle" | undefined;
  /** Columns, and as many rows. `shuffle` always has 2. Default `3`. */
  columns?: 2 | 3 | 4 | 5 | undefined;
  /** Default `"square"`. */
  shape?: "square" | "dot" | undefined;
  /** 16, 24 or 40px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}
export type GridLoaderProps = GridLoaderOwnProps & Omit<PartProps<"span">, "children">;

/**
 * The side of a cell and the gap for 2, 3, 4 and 5 columns, in px at the normal text size. Whole ones,
 * or some cells would look blurred. Where they come to less than the box, the grid stands in its middle.
 */
const measures = {
  sm: [
    [7, 2],
    [4, 2],
    [3, 1],
    [2, 1],
  ],
  md: [
    [10, 4],
    [6, 3],
    [4, 2],
    [4, 1],
  ],
  lg: [
    [17, 6],
    [10, 5],
    [7, 4],
    [6, 2],
  ],
} as const;

/** In seconds. As long for 4 cells as for 25. */
const round = 1.6;

/** When a cell's turn is, counted from 0. Cells with the same number light up together. */
const turns = {
  diagonal: (row: number, column: number) => row + column,
  center: (row: number, column: number, side: number) =>
    Math.hypot(row - (side - 1) / 2, column - (side - 1) / 2),
  rows: (row: number, column: number, side: number) => row * side + column,
  snake: (row: number, column: number, side: number) =>
    row * side + (row % 2 ? side - 1 - column : column),
  spiral(row: number, column: number, side: number) {
    const end = side - 1;
    // How many rings lie outside this one, how many cells they have, and how far one edge of it goes.
    const ring = Math.min(row, column, end - row, end - column);
    const before = side ** 2 - (side - 2 * ring) ** 2;
    const edge = end - 2 * ring;
    if (row === ring) return before + column - ring;
    if (column === end - ring) return before + edge + row - ring;
    if (row === end - ring) return before + 2 * edge + end - ring - column;
    return before + 3 * edge + end - ring - row;
  },
};

/** Where the three squares of `shuffle` begin, in cells, and how each goes on to the next one's place. */
const tiles = [
  { x: 0, y: 0, move: "motion-safe:[animation:glowyx-grid-loader-top_2.4s_ease-in-out_infinite]" },
  { x: 1, y: 0, move: "motion-safe:[animation:glowyx-grid-loader-end_2.4s_ease-in-out_infinite]" },
  { x: 1, y: 1, move: "motion-safe:[animation:glowyx-grid-loader-foot_2.4s_ease-in-out_infinite]" },
];

const at = (x: number, y: number) =>
  `translate(calc(${x}*var(--glowyx-grid-loader-step)),calc(${y}*var(--glowyx-grid-loader-step)))`;

const css = `
@keyframes glowyx-grid-loader-light{0%,85%,100%{opacity:.2}35%{opacity:1}}
@keyframes glowyx-grid-loader-top{0%,50%{transform:${at(0, 0)}}70%,100%{transform:${at(1, 0)}}}
@keyframes glowyx-grid-loader-end{0%,25%{transform:${at(1, 0)}}45%,100%{transform:${at(1, 1)}}}
@keyframes glowyx-grid-loader-foot{0%{transform:${at(1, 1)}}20%,75%{transform:${at(0, 1)}}95%,100%{transform:${at(0, 0)}}}`;

/** A grid of small squares that light up in a pattern while work goes on. */
export const GridLoader = forwardRef<HTMLElement, GridLoaderProps>(function GridLoader(
  { pattern = "diagonal", columns = 3, shape = "square", size = "md", ...props },
  ref,
) {
  const shuffles = pattern === "shuffle";
  const side = shuffles ? 2 : Math.min(5, Math.max(2, Math.round(columns) || 3));
  const [cell, gap] = measures[size][side - 2] as readonly [number, number];
  // An odd rest would put the grid on half a pixel.
  const width = side * cell + (side - 1) * gap;
  const pad = width % 2 ? 1 : 0;
  const look = cn(shape === "dot" ? "rounded-full" : "rounded-[1px]", loaderFill);
  const marked = { "data-pattern": pattern, "data-shape": shape, ...props, size };

  const cells = shuffles
    ? []
    : Array.from({ length: side ** 2 }, (_, index) =>
        turns[pattern](Math.floor(index / side), index % side, side),
      );
  const first = Math.min(...cells);
  const span = Math.max(...cells) - first;
  return useLoader(
    "grid-loader",
    "aspect-square",
    marked,
    ref,
    <>
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-grid-loader", precedence: "default" }}>{css}</style>
      <span
        data-slot="grid-loader-grid"
        className="relative grid shrink-0"
        style={
          {
            // In rem, so that it grows with the reader's text, as its box does.
            width: `${(width + pad) / 16}rem`,
            height: `${(width + pad) / 16}rem`,
            gap: `${gap / 16}rem`,
            gridTemplateColumns: `repeat(${side}, ${cell / 16}rem)`,
            gridAutoRows: `${cell / 16}rem`,
            "--glowyx-grid-loader-step": `${(cell + gap) / 16}rem`,
          } as CSSProperties
        }
      >
        {shuffles
          ? tiles.map(({ x, y, move }) => (
              <span
                key={move}
                data-slot="grid-loader-cell"
                // Physical sides: left-0. They go round clockwise in every language.
                className={cn("absolute top-0 left-0", look, move)}
                style={{ width: `${cell / 16}rem`, height: `${cell / 16}rem`, transform: at(x, y) }}
              />
            ))
          : cells.map((turn, index) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its place.
                key={index}
                data-slot="grid-loader-cell"
                className={cn(
                  "motion-safe:[animation:glowyx-grid-loader-light_1.6s_ease-in-out_infinite]",
                  look,
                )}
                style={{
                  // The pattern as a picture, for when nothing moves.
                  opacity: Number((1 - (span && (0.8 * (turn - first)) / span)).toFixed(2)),
                  animationDelay: `${(((turn - first) / (span + 1) - 1) * round).toFixed(2)}s`,
                }}
              />
            ))}
      </span>
    </>,
  );
});
