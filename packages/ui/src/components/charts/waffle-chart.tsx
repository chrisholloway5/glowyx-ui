"use client";

import { cn } from "cn";
import {
  cloneElement,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type RefAttributes,
  useId,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import {
  isPart,
  mergeShares,
  OTHER_SHARE,
  type ShareRow,
  shareColors,
} from "../../lib/chart-shares.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  colorOf,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { cellAt, cellPlace, shareCells, sharePercents } from "../../lib/waffle-cells.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { PatternDefs, patternMark } from "./chart-patterns.js";
import { ChartShareTable } from "./chart-share-table.js";
import { ChartTooltip } from "./chart-tooltip.js";

export interface WaffleChartOwnProps<T extends object>
  extends Omit<ChartFigureProps, "size" | "animate"> {
  /** One row per part, in the order it fills the squares. The chart never sorts. Of more than eight, the smallest merge into Other. */
  data: readonly T[];
  /** The text or number field that names each part. */
  index: LabelKey<T>;
  /** The number field, and its column header in the legend. */
  series: Omit<ChartSeries<NumericKey<T>>, "color">;
  /** A colour for each row of `data`, in order. Default the eight chart colours. */
  colors?: readonly string[] | undefined;
  /** The whole, when the parts don't fill it: the rest of the squares is muted. */
  total?: number | undefined;
  /** How many squares there are. Default 100, so that each is 1%. */
  cells?: number | undefined;
  /** How many stand beside each other. Default 10. */
  columns?: number | undefined;
  /** Fills row by row from the bottom up, or column by column from the left. Default "rows". */
  direction?: "rows" | "columns" | undefined;
  /** Squares, circles, or an icon of your own: an svg that draws in `currentColor`. Default "square". */
  mark?: "square" | "circle" | ReactElement | undefined;
  /** Beside the squares, always below them, or for screen readers alone. Default "end", which goes below in a narrow place. */
  legend?: "end" | "bottom" | "none" | undefined;
  /** The most the squares grow to: 8, 12 or 16rem wide. The legend takes the rest. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Says below the squares what one stands for, such as "Each square is 1%". */
  unitLabel?: string | undefined;
  /** The picked part, by its text in the index field or by `idKey`, when you hold it. */
  value?: string | null | undefined;
  /** The part that is picked to begin with. */
  defaultValue?: string | null | undefined;
  /** The part that was picked, and null when it is pressed again. With it the legend's names are buttons, so with `legend="none"` nothing can be picked. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The field that holds a row's id, where two rows may have the same name. Default the index field. */
  idKey?: LabelKey<T> | undefined;
  /** Default "Other". */
  otherLabel?: string | undefined;
  /** Default "Total". */
  totalLabel?: string | undefined;
  /** Default "Share". */
  shareLabel?: string | undefined;
  /** What a screen reader hears of a single part, with places for {label}, {value}, {total} and {share}. Default "{value} of {total}". */
  partText?: string | undefined;
  /** What it hears of several, with the same places. Default "{label} is the largest part: {value}, {share}.". */
  largestText?: string | undefined;
}

export type WaffleChartProps<T extends object> = WaffleChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<WaffleChartOwnProps<object>, "data" | "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    data: readonly object[];
    index: string;
    idKey?: string | undefined;
    series: Omit<ChartSeries, "color">;
  };

const slot = "waffle-chart";
/** More parts than this can't be told apart. */
const MOST = 8;
/** A cell with its gap, in the units of the drawing. */
const PITCH = 10;

/** As wide as a Donut Chart's ring, so that the two can stand in for one another. */
const sizes = {
  sm: {
    grid: "max-w-(--glowyx-waffle-chart-width,--spacing(32))",
    alone: "w-(--glowyx-waffle-chart-width,--spacing(32))",
    blank: "min-h-(--glowyx-waffle-chart-width,--spacing(32))",
    px: 128,
  },
  md: {
    grid: "max-w-(--glowyx-waffle-chart-width,--spacing(48))",
    alone: "w-(--glowyx-waffle-chart-width,--spacing(48))",
    blank: "min-h-(--glowyx-waffle-chart-width,--spacing(48))",
    px: 192,
  },
  lg: {
    grid: "max-w-(--glowyx-waffle-chart-width,--spacing(64))",
    alone: "w-(--glowyx-waffle-chart-width,--spacing(64))",
    blank: "min-h-(--glowyx-waffle-chart-width,--spacing(64))",
    px: 256,
  },
} as const;

const palette = Array.from({ length: MOST }, (_, i) => seriesStyle(i).color);

const Chart = forwardRef<HTMLElement, ErasedProps>(function WaffleChart(
  {
    data,
    index,
    series,
    colors,
    total,
    cells = 100,
    columns = 10,
    direction = "rows",
    mark = "square",
    legend = "end",
    size = "md",
    unitLabel,
    value: given,
    defaultValue,
    onValueChange,
    idKey,
    otherLabel = "Other",
    totalLabel = "Total",
    shareLabel = "Share",
    partText = "{value} of {total}",
    largestText = "{label} is the largest part: {value}, {share}.",
    indexLabel,
    noValueLabel = "No data",
    format,
    locale: givenLocale,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(givenLocale);
  const id = useId();
  // React 18 writes colons, which Safari doesn't take in a reference.
  const markId = `${id.replace(/[^\w-]/g, "_")}-mark`;
  /** The part that is pointed at, and the cell of it when that is in the drawing. */
  const [hovered, setHovered] = useState<{ id: number; cell: number | null } | null>(null);

  const rows = mergeShares(
    data.map((row, id) => ({
      id,
      key: labelOf(row, idKey ?? index),
      label: labelOf(row, index),
      value: readValue(row, series.key),
    })),
    MOST,
    otherLabel,
  );
  const drawn = rows.filter(isPart);
  const values = drawn.map(({ value }) => value);
  const sum = values.reduce((all, value) => all + value, 0);
  const whole = total !== undefined && total > 0 ? total : undefined;
  const number = exactFormat([...rows.map(({ value }) => value), whole ?? sum], locale, format);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const percents = sharePercents(values, whole);
  const tints = shareColors(drawn, data.length, colors?.length ? colors : palette, MOST);

  const count = Math.max(1, Math.round(cells) || 1);
  const asked = Math.min(count, Math.max(1, Math.round(columns) || 1));
  const down = Math.ceil(count / asked);
  // Filled column by column, fewer columns than asked for may take them all: 12 in 5 columns are 4 of 3.
  const across = direction === "columns" ? Math.ceil(count / down) : asked;
  const shared = shareCells(values, count, whole);
  let next = 0;
  const parts = drawn.map((row, i) => {
    const from = next;
    next += shared.cells[i] as number;
    const share = percents[i] as number;
    return {
      ...row,
      from,
      to: next,
      color: tints[i] as string,
      text: number.format(row.value),
      // A little isn't nothing.
      share: share === 0 ? `<${percent.format(0.01)}` : percent.format(share / 100),
    };
  });
  const partOf = new Map(parts.map((part) => [part.id, part]));

  const [picked, setPicked] = useOwnState(given, defaultValue ?? null, onValueChange);
  // A value alone shows which one is picked, and leaves picking to something else on the page.
  const canPick =
    legend !== "none" &&
    (onValueChange !== undefined || (given === undefined && defaultValue !== undefined));
  const selected =
    picked === null ? undefined : rows.find(({ key }) => key !== null && key === picked);
  const pick = (row: ShareRow | undefined) => {
    if (canPick && row && row.key !== null) setPicked(row.key === picked ? null : row.key);
  };
  const pointed = hovered ? partOf.get(hovered.id) : undefined;
  const active = pointed ?? (selected && partOf.get(selected.id));

  // A pixel in the units of the drawing, at its full width.
  const pixel = (across * PITCH) / sizes[size].px;
  const gap = Math.min(PITCH / 4, 2 * pixel);
  const side = round(PITCH - gap);
  /** The part under a pointer. The gaps belong to the cells, or everything would flicker as it moves. */
  const under = ({ currentTarget, clientX, clientY }: MouseEvent<SVGSVGElement>) => {
    const box = currentTarget.getBoundingClientRect();
    const column = Math.floor(((clientX - box.left) / box.width) * across);
    const row = Math.floor(((box.bottom - clientY) / box.height) * down);
    if (column < 0 || column >= across || row < 0 || row >= down) return null;
    const cell = cellAt(column, row, across, down, direction);
    const part = parts.find(({ from, to }) => cell >= from && cell < to);
    return part ? { id: part.id, cell } : null;
  };
  const pointer = {
    onPointerMove: (event: MouseEvent<SVGSVGElement>) => {
      const now = under(event);
      if (now?.id !== hovered?.id || now?.cell !== hovered?.cell) setHovered(now);
    },
    onPointerLeave: () => setHovered(null),
    onClick: canPick
      ? (event: MouseEvent<SVGSVGElement>) => {
          const now = under(event);
          if (now) pick(partOf.get(now.id));
        }
      : undefined,
  };

  // By attributes too: in a copy made by <use>, Chromium goes by an icon's own width of 24 and not by the class.
  const icon =
    typeof mark === "string"
      ? null
      : cloneElement(unwrapElement(mark) as ReactElement<{ width?: string; height?: string }>, {
          width: "100%",
          height: "100%",
        });
  const marks = (from: number, to: number) =>
    Array.from({ length: to - from }, (_, i) => from + i).map((cell) => {
      const { column, row } = cellPlace(cell, across, down, direction);
      return (
        <use
          key={cell}
          href={`#${markId}`}
          x={round(column * PITCH + gap / 2)}
          y={round((down - 1 - row) * PITCH + gap / 2)}
          width={side}
          height={side}
        />
      );
    });

  const say = (template: string, part: (typeof parts)[number]) =>
    fillTemplate(template, {
      label: part.label,
      value: part.text,
      total: number.format(whole ?? sum),
      share: part.share,
    });
  const largest = parts[values.indexOf(Math.max(...values))];
  const place =
    pointed && typeof hovered?.cell === "number"
      ? cellPlace(hovered.cell, across, down, direction)
      : null;
  const empty = rows.every(({ value }) => value === null);
  const head = [indexLabel ?? index, series.label, shareLabel] as const;
  const { grid, alone, blank } = sizes[size];

  return (
    <ChartFigure
      {...props}
      ref={ref as ForwardedRef<HTMLElement>}
      slot={slot}
      classes={cn(
        // By itself it is as wide as its squares, so that it can stand in a row.
        legend === "none" && !props.showLabel && [alone, "max-w-full"],
        empty && blank,
      )}
      empty={empty}
      summaryText={
        largest && (parts.length > 1 || whole)
          ? say(parts.length > 1 ? largestText : partText, largest)
          : undefined
      }
      table={
        // The legend is a table itself.
        legend === "none"
          ? {
              head,
              rows: rows.map(({ id, label, value }) => ({
                header: label,
                cells: [
                  value === null ? noValueLabel : number.format(value),
                  partOf.get(id)?.share ?? "",
                ],
              })),
              foot: { header: totalLabel, cells: [number.format(whole ?? sum), ""] },
            }
          : undefined
      }
      handle={{
        label: props.label,
        rows: rows.map(({ label }) => label),
        visible: rows.map((_, row) => row),
        values: [rows.map(({ value }) => value)],
        series: [
          {
            ...seriesStyle(0),
            key: series.key,
            label: series.label,
            index: 0,
            hidden: false,
            dimmed: false,
            muted: false,
            axis: "start",
            swatch: "cell",
          },
        ],
        show: (row) => {
          const part = rows[row];
          setHovered(part ? { id: part.id, cell: null } : null);
        },
        hide: () => setHovered(null),
      }}
    >
      <div
        data-slot={`${slot}-body`}
        className={cn(
          "flex flex-col items-center gap-(--glowyx-waffle-chart-gap,--spacing(4))",
          legend === "end" && "@sm:flex-row",
        )}
      >
        <div data-slot={`${slot}-box`} className={cn("flex w-full flex-col gap-2", grid)}>
          <div data-slot={`${slot}-plot`} className="@container relative">
            <svg
              data-slot={`${slot}-svg`}
              aria-hidden="true"
              viewBox={`0 0 ${across * PITCH} ${down * PITCH}`}
              className="block w-full"
              style={{ aspectRatio: `${across} / ${down}` }}
              {...pointer}
            >
              <symbol id={markId} viewBox="0 0 10 10" overflow="visible">
                {icon ? (
                  <g data-slot={`${slot}-icon`} className="[&>svg]:size-full!">
                    {icon}
                  </g>
                ) : (
                  <rect
                    data-slot={`${slot}-shape`}
                    width="10"
                    height="10"
                    className="[vector-effect:non-scaling-stroke]"
                    style={{
                      rx:
                        mark === "circle"
                          ? 5
                          : // With larger text the radius grows and the drawing's units don't.
                            `min(var(--radius) / 4 * ${round((pixel * PITCH) / side)}, 2px)`,
                    }}
                  />
                )}
              </symbol>
              <PatternDefs id={id} colors={tints} pixel={(pixel * PITCH) / side} />
              {parts.map(({ id: part, from, to, color }, i) => {
                const look = icon
                  ? {
                      className: "text-(--chart-color) forced-colors:text-[CanvasText]",
                      style: colorOf(color),
                    }
                  : patternMark({ id, index: i, color, patterns: false });
                return (
                  <g
                    key={part}
                    data-slot={`${slot}-part`}
                    data-dimmed={active && active.id !== part ? "" : undefined}
                    className={cn(
                      "transition-opacity duration-150 data-dimmed:opacity-35 motion-reduce:transition-none",
                      canPick && part !== OTHER_SHARE && "cursor-(--glowyx-cursor-action,pointer)",
                      look.className,
                    )}
                    style={look.style}
                  >
                    {marks(from, to)}
                  </g>
                );
              })}
              <g
                data-slot={`${slot}-rest`}
                className={
                  icon
                    ? "text-muted-foreground/30 forced-colors:text-[CanvasText] forced-colors:opacity-40"
                    : // Dashes tell it from a part whose pattern is hollow.
                      "fill-muted forced-colors:fill-[Canvas] forced-colors:stroke-[GrayText] forced-colors:[stroke-dasharray:2_2]"
                }
              >
                {marks(next, count)}
              </g>
            </svg>
            {pointed && place ? (
              <ChartTooltip
                x={((place.column + 0.5) / across) * 100}
                y={((down - place.row - 0.5) / down) * 100}
                clear={16}
                title={pointed.label}
                rows={[{ label: series.label, value: pointed.text, note: pointed.share }]}
              />
            ) : null}
          </div>
          {unitLabel ? (
            <p data-slot={`${slot}-unit`} className="text-center text-muted-foreground">
              {unitLabel}
            </p>
          ) : null}
        </div>
        {legend === "none" ? null : (
          <ChartShareTable
            slot={slot}
            label={props.label}
            rows={rows.map((row) => {
              const part = partOf.get(row.id);
              return {
                id: row.id,
                label: row.label,
                value: row.value === null ? null : number.format(row.value),
                share: part?.share,
                color: part?.color,
                pattern: part && !icon ? parts.indexOf(part) : undefined,
                canPick: canPick && row.key !== null,
              };
            })}
            head={head}
            noValueLabel={noValueLabel}
            totalLabel={totalLabel}
            total={number.format(whole ?? sum)}
            patterns={{ id, patterns: false, pixel }}
            size={size}
            padded={canPick || given !== undefined}
            picked={selected?.id}
            onPick={canPick ? (id) => pick(rows.find((row) => row.id === id)) : undefined}
            onHover={(id) => setHovered(id === null ? null : { id, cell: null })}
          />
        )}
      </div>
    </ChartFigure>
  );
});

/** Parts of a whole as squares out of a hundred, or as things out of all there are. */
export const WaffleChart = Chart as unknown as <T extends object>(
  props: WaffleChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
