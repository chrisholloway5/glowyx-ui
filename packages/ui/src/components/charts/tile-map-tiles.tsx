"use client";

import { cn } from "cn";
import type { CSSProperties } from "react";
import { noValueFill } from "../../lib/chart-color-scale.js";
import { round } from "../../lib/chart-utils.js";
import type { TileBox, TileGrid } from "../../lib/tile-map-layouts.js";

const slot = "tile-map";

/** Up to so many letters of a value, and the tile that has room for them. */
const rooms = [
  [3, "@max-[1.75rem]:hidden"],
  [5, "@max-[2.1rem]:hidden"],
  [7, "@max-[2.7rem]:hidden"],
  [9, "@max-[3.4rem]:hidden"],
  [Number.POSITIVE_INFINITY, "@max-[4.5rem]:hidden"],
] as const;

const hexagon = "[clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]";
/** The corners of a square tile, and of its sample in the legend. */
export const tileCorner = "rounded-(--glowyx-tile-map-radius,calc(var(--radius)*0.4))";

const placed = ({ left, top, width, height }: TileBox): CSSProperties => ({
  left: `${left}%`,
  top: `${top}%`,
  width: `${width}%`,
  height: `${height}%`,
});

/** The line around a tile: the one a reader is on, or the one that is picked, which keeps it. */
function Outline({ box, hex, picked }: { box: TileBox; hex: boolean; picked: boolean }) {
  const part = picked ? "picked" : "active";
  if (!hex) {
    return (
      <span
        data-slot={`${slot}-${part}`}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute outline-2",
          tileCorner,
          picked
            ? "border-2 border-card outline-primary forced-colors:outline-[Highlight]"
            : "outline-foreground",
        )}
        style={placed(box)}
      />
    );
  }
  const shape = { d: "M50 0L100 25V75L50 100L0 75V25Z", vectorEffect: "non-scaling-stroke" };
  return (
    <svg
      data-slot={`${slot}-${part}`}
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute overflow-visible fill-none"
      style={placed(box)}
    >
      {picked ? (
        <path data-slot={`${slot}-gap`} {...shape} strokeWidth="7" className="stroke-card" />
      ) : null}
      <path
        data-slot={`${slot}-line`}
        {...shape}
        strokeWidth={picked ? 3 : 2}
        className={picked ? "stroke-primary forced-colors:stroke-[Highlight]" : "stroke-foreground"}
      />
    </svg>
  );
}

/** What a tile shows. */
export interface TileCell {
  id: string;
  short: string;
  /** The value, or the letter of a kind. Empty where there is none. */
  mark: string;
  /** Its colour, and the text's on it. A tile without one is hatched. */
  fill: string | undefined;
  ink: string | undefined;
}

export interface TileMapTilesProps {
  cells: readonly TileCell[];
  grid: TileGrid;
  showValues: boolean;
  /** The places in `cells` of the tile one is on and of the picked one. Any other number is none. */
  active: number | null;
  picked: number;
}

/** The tiles of a Tile Map with what is written on them, and the lines around two of them. */
export function TileMapTiles({ cells, grid, showValues, active, picked }: TileMapTilesProps) {
  const hex = grid.hexagon;
  const longest = Math.max(1, ...cells.map(({ short }) => short.length));
  const letters = Math.max(1, ...cells.map(({ mark }) => mark.length));
  const room = rooms.find(([most]) => letters <= most)?.[1];
  const pickedBox = grid.tiles[picked];
  const activeBox = active === null ? undefined : grid.tiles[active];
  return (
    <>
      {cells.map(({ id, short, mark, fill, ink }, i) => (
        <span
          key={id}
          data-slot={`${slot}-tile`}
          data-id={id}
          data-missing={fill ? undefined : ""}
          aria-hidden="true"
          className="@container pointer-events-none absolute p-[0.5px] @sm:p-px"
          style={placed(grid.tiles[i] as TileBox)}
        >
          <span
            data-slot={`${slot}-face`}
            className={cn(
              "relative isolate flex size-full flex-col items-center justify-center gap-[6cqi] font-medium leading-none [print-color-adjust:exact]",
              hex ? hexagon : tileCorner,
              fill
                ? hex
                  ? // Its shape is cut out, so its edge in forced colours is a hexagon around a smaller one.
                    "forced-colors:bg-[CanvasText]! forced-colors:before:absolute forced-colors:before:inset-[1.5px] forced-colors:before:-z-1 forced-colors:before:bg-[Canvas] forced-colors:before:[clip-path:inherit]"
                  : "forced-colors:border forced-colors:border-[CanvasText]"
                : [noValueFill, "text-foreground forced-colors:text-[CanvasText]"],
            )}
            style={{ background: fill, color: ink }}
          >
            <bdi
              data-slot={`${slot}-code`}
              // Hatching would run through the letters.
              className={
                fill
                  ? undefined
                  : "rounded-xs bg-card px-[4cqi] py-[2cqi] forced-colors:bg-[Canvas]"
              }
              style={{ fontSize: `min(42cqi, ${round(130 / longest)}cqi, 0.8125rem)` }}
            >
              {short}
            </bdi>
            {mark ? (
              <bdi
                data-slot={`${slot}-value`}
                // Without colours the value has to say it.
                className={cn(
                  "font-normal tabular-nums",
                  room,
                  !showValues && "not-forced-colors:hidden",
                )}
                style={{ fontSize: `min(28cqi, ${round(150 / letters)}cqi, 0.75rem)` }}
                suppressHydrationWarning
              >
                {mark}
              </bdi>
            ) : null}
          </span>
        </span>
      ))}
      {pickedBox ? <Outline box={pickedBox} hex={hex} picked /> : null}
      {activeBox ? <Outline box={activeBox} hex={hex} picked={false} /> : null}
    </>
  );
}
