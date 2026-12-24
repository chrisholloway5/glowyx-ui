"use client";

import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { useActivePlace } from "../../hooks/use-active-place.js";
import { type ChartCursor, useChartCursor } from "../../hooks/use-chart-cursor.js";
import { matrixStep } from "../../lib/mark-steps.js";
import { ChartFigurePlot } from "./chart-figure.js";
import { ChartTooltip, type ChartTooltipProps } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";
import { cellUnder, MatrixCells, type MatrixCellsProps } from "./matrix-cells.js";

/** Lets the chart around the plot, or its panel, point at a mark. */
export type MatrixPointer = Pick<ChartCursor, "show" | "hide">;

export interface MatrixPlotProps extends Omit<MatrixCellsProps, "active" | "picked" | "follow"> {
  /** The chart's name. */
  label: string;
  /** The ids of the marks, in the slider's order. */
  items: readonly string[];
  /** Where each mark lies, as `row * columns + column`. Default one in every place, row by row. */
  places?: readonly number[] | undefined;
  /** Whether something stands in a place. Page Up and Page Down then go to the next one that is filled, and only such are picked. */
  filled?: ((index: number) => boolean) | undefined;
  nameAt: (index: number) => string;
  /** What the slider says. */
  textAt: (index: number) => string;
  tooltipAt: (index: number) => Pick<ChartTooltipProps, "title" | "rows" | "note">;
  /** The most the matrix grows to, as CSS has it. Five cells in a wide card would otherwise be five huge squares. */
  maxWidth: string;
  /** Whether a mark is the picked one. Two are where one half of the matrix repeats the other. */
  isPicked?: ((index: number) => boolean) | undefined;
  /** What a press does. Without it nothing can be picked. */
  onPick?: ((index: number) => void) | undefined;
  actionText: (name: string, picked: boolean) => string;
  hintLabel: string;
  pointer?: { current: MatrixPointer | null } | undefined;
}

/**
 * The cells of a matrix with their cursor, their tooltip and the button that picks one. It is apart from the figure, whose
 * table would otherwise render again at every step.
 */
export function MatrixPlot({
  label,
  items,
  places,
  filled,
  nameAt,
  textAt,
  tooltipAt,
  maxWidth,
  isPicked,
  onPick,
  actionText,
  hintLabel,
  pointer,
  ...cells
}: MatrixPlotProps) {
  const { slot, rows, columns } = cells;
  const count = columns.length;
  const indexOf = useMemo(
    () => (places ? new Map(places.map((place, index) => [place, index])) : null),
    [places],
  );
  const placeOf = (index: number) => {
    const place = places ? (places[index] ?? 0) : index;
    return { row: Math.floor(place / count), column: place % count };
  };
  /** The mark that was pressed last: of two that are picked, the one to outline. */
  const [pressed, setPressed] = useState(-1);
  const pickedAt = !isPicked
    ? -1
    : pressed >= 0 && pressed < items.length && isPicked(pressed)
      ? pressed
      : items.findIndex((_, index) => isPicked(index));
  const pick = onPick
    ? (index: number) => {
        if (filled?.(index) === false) return;
        setPressed(index);
        onPick(index);
      }
    : undefined;

  const plotRef = useRef<HTMLDivElement>(null);
  const cursor = useChartCursor({
    items,
    plotRef,
    start:
      pickedAt < 0 && filled
        ? Math.max(
            0,
            items.findIndex((_, index) => filled(index)),
          )
        : Math.max(0, pickedAt),
    locate: (at) => {
      const under = cellUnder(at, plotRef.current);
      if (!under) return null;
      const place = under.row * count + under.column;
      return indexOf ? (indexOf.get(place) ?? null) : place;
    },
    step: (from, key) =>
      matrixStep({
        rows: rows.length,
        columns: count,
        places,
        filled,
        // In a right-to-left page the columns run from the right.
        rtl: plotRef.current !== null && getComputedStyle(plotRef.current).direction === "rtl",
      })(from, key),
    textAt,
    onPick: pick,
  });
  const { active, index, show, hide } = cursor;
  useEffect(() => {
    if (!pointer) return;
    pointer.current = { show, hide };
    return () => {
      pointer.current = null;
    };
  }, [pointer, show, hide]);
  const place = useActivePlace(plotRef, `${slot}-active`, active);

  return (
    <>
      <ChartFigurePlot
        slot={slot}
        label={label}
        cursor={cursor}
        plotRef={plotRef as RefObject<HTMLDivElement>}
      >
        <div data-slot={`${slot}-room`} style={{ maxWidth }}>
          <MatrixCells
            {...cells}
            active={active === null ? null : placeOf(active)}
            picked={pickedAt < 0 ? null : placeOf(pickedAt)}
            follow={cursor.inUse && !cursor.byPointer}
          />
        </div>
        {active !== null && place ? <ChartTooltip {...place} {...tooltipAt(active)} /> : null}
      </ChartFigurePlot>
      {pick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={index === null ? hintLabel : nameAt(index)}
          actionLabel={
            index === null || filled?.(index) === false
              ? undefined
              : actionText(nameAt(index), isPicked?.(index) ?? false)
          }
          onAction={index === null ? undefined : () => pick(index)}
        />
      ) : null}
    </>
  );
}
