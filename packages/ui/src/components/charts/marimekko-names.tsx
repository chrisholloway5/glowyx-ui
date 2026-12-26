"use client";

import { cn } from "cn";
import { Fragment, type RefObject, useRef } from "react";
import { useElementSize } from "../../hooks/use-element-size.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { round } from "../../lib/chart-utils.js";
import { type MarimekkoColumn, placeNames, spacedNames } from "../../lib/marimekko-layout.js";

// Physical sides: pr-2. A plot runs from left to right on every page, with its scale and the names of its rows on the left.

/** "auto" stands the columns up, and lays them down as rows in a plot under 28rem. */
export type MarimekkoWay = "vertical" | "horizontal" | "auto";

export interface MarimekkoNamesProps {
  slot: string;
  way: MarimekkoWay;
  columns: readonly MarimekkoColumn[];
  names: readonly string[];
  /** What each column is of all, or nothing where that says nothing. */
  shares: readonly string[];
  /** The numbers of the scale, as they are written, from 0 up and evenly apart. */
  ticks: readonly string[];
  /** Whether the names stand below the columns: over low ones they would hang in the air. */
  below: boolean;
  /** The column that one is on. */
  active: number | undefined;
  /** The box with the tiles. */
  areaRef: RefObject<HTMLDivElement | null>;
}

const name = "min-w-0 font-medium transition-colors motion-reduce:transition-none";

/** The names of the columns and the scale, around the tiles, for both ways the chart may lie. */
export function MarimekkoNames({
  slot,
  way,
  columns,
  names,
  shares,
  ticks,
  below,
  active,
  areaRef,
}: MarimekkoNamesProps) {
  const emRef = useRef<HTMLSpanElement>(null);
  const area = useElementSize(areaRef);
  const em = useElementSize(emRef, { round: false })?.height || 12;
  // Before a browser has measured it, a chart of a middling size.
  const width = area?.width || 40 * em;
  const height = area?.height || 14 * em;
  // The digit is a little over half as wide as the letters are high, and so are most letters.
  const wide = (text: string) => longestText([text]) * em * 0.56;

  const placed =
    way === "horizontal"
      ? []
      : placeNames(
          columns,
          names.map((text, i) => [
            Math.max(wide(text), wide(shares[i] ?? "")) + 4,
            wide(`${text} ${shares[i] ?? ""}`) + 4,
          ]),
          width,
        );
  const spaced = way === "vertical" ? [] : spacedNames(columns, 1.3 * em, height);
  // In rem: the names in their columns, and those too long for them on a line further out.
  const lines = shares.length > 0 ? 2 : 1;
  const far = placed.some((place) => place?.line === 1) ? 1.5 : 0;
  const tone = (column: number) => (column === active ? "text-foreground" : undefined);
  const last = Math.max(1, ticks.length - 1);
  const widest = longestText(ticks);
  const nameOf = (i: number, className?: string) => (
    <span data-slot={`${slot}-name`} className={cn(name, className)}>
      <bdi>{names[i]}</bdi>
    </span>
  );
  const shareOf = (i: number) =>
    shares[i] ? (
      <span data-slot={`${slot}-share`} className="shrink-0 tabular-nums" suppressHydrationWarning>
        {shares[i]}
      </span>
    ) : null;

  return (
    <>
      <span ref={emRef} data-slot={`${slot}-em`} className="invisible absolute h-[1em] w-0" />
      {way === "horizontal" ? null : (
        <>
          <div
            data-slot={`${slot}-names`}
            className={cn(
              // Places in pixels are a moment behind a plot that gets narrower, and the page would scroll for so long.
              "relative col-start-2 overflow-x-clip text-muted-foreground leading-4",
              below ? "row-start-3" : "row-start-1",
              way === "auto" && "@max-[28rem]:hidden",
            )}
            style={{ height: `${far + lines + 0.25}rem` }}
          >
            {columns.map(({ at, wide: size }, i) => {
              const place = placed[i];
              if (!place) return null;
              const isFar = place.line === 1;
              const top = isFar ? (below ? lines + 0.75 : 0) : below ? 0.25 : far;
              return (
                <Fragment
                  // biome-ignore lint/suspicious/noArrayIndexKey: a column is its place in the data, and names may repeat
                  key={i}
                >
                  <span
                    data-slot={`${slot}-column-name`}
                    data-far={isFar ? "" : undefined}
                    className={cn(
                      "absolute flex",
                      isFar
                        ? "justify-center gap-1 whitespace-nowrap"
                        : "flex-col items-center px-0.5",
                      tone(i),
                    )}
                    style={{ left: round(place.left), width: round(place.width), top: `${top}rem` }}
                    suppressHydrationWarning
                  >
                    {nameOf(i, "max-w-full truncate")}
                    {shareOf(i)}
                  </span>
                  {isFar ? (
                    <span
                      data-slot={`${slot}-hairline`}
                      className="absolute w-px bg-border forced-colors:bg-[CanvasText]"
                      style={{
                        left: `${round(at + size / 2)}%`,
                        top: below ? 2 : "1.125rem",
                        height: `calc(${lines + 0.625}rem - 2px)`,
                      }}
                    />
                  ) : null}
                </Fragment>
              );
            })}
          </div>
          <div
            data-slot={`${slot}-scale`}
            className={cn(
              "relative col-start-1 row-start-2 text-end text-muted-foreground tabular-nums leading-4",
              way === "auto" && "@max-[28rem]:hidden",
            )}
            style={{ width: `calc(${widest}ch + 0.5rem)` }}
            suppressHydrationWarning
          >
            {ticks.map((text, i) => (
              <span
                key={text}
                data-slot={`${slot}-tick`}
                className="absolute inset-x-0 translate-y-1/2 pr-2"
                style={{ bottom: `${round((i / last) * 100)}%` }}
                suppressHydrationWarning
              >
                {text}
              </span>
            ))}
          </div>
        </>
      )}
      {way === "vertical" ? null : (
        <>
          <div
            data-slot={`${slot}-row-names`}
            className={cn(
              "relative col-start-1 row-start-2 text-muted-foreground leading-4",
              way === "auto" && "@min-[28rem]:hidden",
            )}
            style={{
              width: `min(40cqi, ${longestText(names.map((text, i) => `${text} ${shares[i] ?? ""}`)) + 1}ch + 0.5rem)`,
            }}
            suppressHydrationWarning
          >
            {columns.map(({ at, wide: size }, i) =>
              spaced[i] ? (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a column is its place in the data, and names may repeat
                  key={i}
                  data-slot={`${slot}-column-name`}
                  className={cn(
                    "absolute inset-x-0 flex -translate-y-1/2 items-center justify-end gap-1 pr-2 text-end",
                    tone(i),
                  )}
                  style={{ top: `${round(at + size / 2)}%` }}
                >
                  {/* A high row has room for a long name on two lines. */}
                  {nameOf(
                    i,
                    (size / 100) * height > 2.8 * em ? "wrap-anywhere line-clamp-2" : "truncate",
                  )}
                  {shareOf(i)}
                </span>
              ) : null,
            )}
          </div>
          <div
            data-slot={`${slot}-scale`}
            className={cn(
              "relative col-start-2 row-start-3 mt-1 h-4 text-center text-muted-foreground tabular-nums leading-4",
              way === "auto" && "@min-[28rem]:hidden",
            )}
          >
            {ticks.map((text, i) => (
              <span
                key={text}
                data-slot={`${slot}-tick`}
                className={cn(
                  "absolute -translate-x-1/2",
                  i % 2 === 1 && last > 2 && "@max-[20rem]:hidden",
                )}
                style={{ left: `${round((i / last) * 100)}%` }}
                suppressHydrationWarning
              >
                {text}
              </span>
            ))}
          </div>
        </>
      )}
    </>
  );
}
