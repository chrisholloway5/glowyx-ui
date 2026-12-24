"use client";

import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { type ChartCursor, useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHeatmapPlace } from "../../hooks/use-heatmap-place.js";
import type { PartProps } from "../../hooks/use-part.js";
import { type ColorScaleOptions, noValueFill } from "../../lib/chart-color-scale.js";
import { seriesStyle, shadeOf } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { exactFormat, type LabelKey, type NumericKey, round } from "../../lib/chart-utils.js";
import {
  type HeatmapSum,
  type HeatmapView,
  readHeatmap,
  type ValueLabel,
} from "../../lib/heatmap-values.js";
import { matrixStep } from "../../lib/mark-steps.js";
import {
  ChartFigure,
  ChartFigurePlot,
  type ChartFigureProps,
  chartHeights,
} from "./chart-figure.js";
import { ChartScaleLegend, type ChartScaleLegendProps } from "./chart-scale-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";
import { cellUnder, MatrixCells } from "./matrix-cells.js";

/** A column: the field its cells read, and its name. */
export interface HeatmapColumn<K extends string = string> {
  key: K;
  label: string;
}

/** A kind of cell, for cells that hold no number. */
export interface HeatmapCategory {
  /** What stands in the data. */
  key: string;
  label: string;
  /** Any CSS colour. Default the chart colours, in order. */
  color?: string | undefined;
  /** A letter or a sign to write in the cell. Default the label. */
  mark?: string | undefined;
}

/** The cell that was picked. */
export interface HeatmapCell {
  /** The place of its row in `data`. */
  row: number;
  /** The key of its column. */
  column: string;
}

export interface HeatmapOwnProps<T extends object = object>
  extends Omit<ChartFigureProps, "animate"> {
  /** One row of cells each. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T>;
  /** The columns, from first to last. */
  series: readonly HeatmapColumn<NumericKey<T> | LabelKey<T>>[];
  /** How values turn into steps of colour. Default five equal steps from little to much. */
  scale?: ColorScaleOptions | undefined;
  /** What the cells can be, when they hold a kind and not a number. The fields then hold the key of one. */
  categories?: readonly HeatmapCategory[] | undefined;
  /** A filled cell, or a circle whose area grows with the value. Default "cell". */
  mark?: "cell" | "circle" | undefined;
  /** Whether values are written in the cells. "auto" does where they fit. Categories always are. Default "auto". */
  showValues?: "auto" | "always" | "never" | undefined;
  /** How many times as wide as high a cell is, or "fill" for rows that share the chart's height. Default 1, or what its text and the column's name need. */
  cellRatio?: number | "fill" | undefined;
  /** Whether the steps, or the categories, are explained below. Default true. */
  legend?: boolean | undefined;
  /** What a screen reader says of a step in the legend. Default "0 to 40", and "80 and over" for one without an end. */
  rangeLabel?: ChartScaleLegendProps["rangeLabel"] | undefined;
  /** Names over neighbouring columns. Their spans add up to the number of columns. */
  columnGroups?: readonly { label: string; span: number }[] | undefined;
  /** Sums at the end of the rows, below the columns, or both. Default "none". */
  totals?: "none" | "rows" | "columns" | "both" | undefined;
  /** Default "Total". */
  totalLabel?: string | undefined;
  /** What a value is, with a place for {value}: "{value} orders", or `{ one, other }` with the plural forms. */
  valueLabel?: ValueLabel | undefined;
  /**
   * The summary for screen readers, with places for {highest}, {highestAt}, {lowest} and {lowestAt}. Default "Highest:
   * {highest} at {highestAt}. Lowest: {lowest} at {lowestAt}."
   */
  extremesLabel?: string | undefined;
  /** The picked cell as "row:column", by the row's text and the column's key. With it or `onValueChange` cells can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked cell, and with null when it is pressed again. */
  onValueChange?: ((value: string | null, cell: HeatmapCell | null) => void) | undefined;
  /** The field that tells rows apart, where two have the same name. Default the index field. */
  idKey?: LabelKey<T> | undefined;
  /** The button below. Default "Select {name}" and "Deselect {name}". */
  actionText?: ((name: string, picked: boolean) => string) | undefined;
  /** What stands there before a cell was pointed at. Default "Point at a cell to select it". */
  hintLabel?: string | undefined;
}

export type HeatmapProps<T extends object = object> = HeatmapOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<HeatmapOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly HeatmapColumn[];
    idKey?: string | undefined;
  };

const slot = "heatmap";

/** The height that cells don't grow past, in rem. */
const cellSizes = { sm: 1.75, md: 2.5, lg: 3.5 } as const;
/** The room for a text of so many letters, in rem. */
const roomFor = (letters: number) => letters * 0.47 + 0.5;
/** Each text goes its own way: in a right-to-left page "-16%" would otherwise be written "16%-". */
const ownWay =
  "[&_[data-slot=heatmap-total]]:[unicode-bidi:plaintext] [&_[data-slot=heatmap-value]]:[unicode-bidi:plaintext]";
/** The sums as they are drawn. */
const drawn = (sums: readonly HeatmapSum[]) =>
  sums.map(({ text, share }) => ({ text: text ?? "–", share }));

interface PlotProps extends Pick<ErasedProps, "cellRatio" | "columnGroups"> {
  label: string;
  /** The picked cell. */
  picked: string | null;
  /** Left out where cells can't be picked. */
  onPick: ((value: string | null, cell: HeatmapCell | null) => void) | undefined;
  /** Where the cursor keeps its cell while the data is away. */
  keep: { current: string | null };
  mark: "cell" | "circle";
  actionText: (name: string, picked: boolean) => string;
  hintLabel: string;
  noValueLabel: string;
  view: HeatmapView;
  columns: readonly HeatmapColumn[];
  size: "sm" | "md" | "lg";
  showValues: "auto" | "always" | "never";
  sums: Parameters<typeof MatrixCells>[0]["totals"];
  /** Lets the chart around it point at a cell. */
  connect: (cursor: Pick<ChartCursor, "show" | "hide">) => void;
}

/** The cells with their cursor: apart from the figure, whose table would otherwise render at every step. */
function HeatmapPlot({
  label,
  view,
  columns,
  mark,
  size,
  showValues,
  cellRatio,
  columnGroups,
  sums,
  picked,
  onPick,
  keep,
  actionText,
  hintLabel,
  noValueLabel,
  connect,
}: PlotProps) {
  const { rows, cellAt, letters } = view;
  const count = columns.length;
  const ids = useMemo(
    () => rows.flatMap(({ id }) => columns.map(({ key }) => `${id}:${key}`)),
    [rows, columns],
  );
  const names = useMemo(() => columns.map(({ key, label }) => ({ id: key, label })), [columns]);
  const placeOf = (at: number) => ({ row: Math.floor(at / count), column: at % count });
  const nameOf = (at: number) => {
    const { row, column } = placeOf(at);
    return `${rows[row]?.label}, ${columns[column]?.label}`;
  };
  const textOf = (at: number) => {
    const { row, column } = placeOf(at);
    return view.textAt(row, column) ?? noValueLabel;
  };

  const pickedAt = picked === null ? -1 : ids.indexOf(picked);
  const pick = (at: number) => {
    const { row, column } = placeOf(at);
    if (at === pickedAt) onPick?.(null, null);
    else onPick?.(ids[at] as string, { row, column: (columns[column] as HeatmapColumn).key });
  };

  const plotRef = useRef<HTMLDivElement>(null);
  const cursor = useChartCursor({
    items: ids,
    plotRef,
    start: Math.max(0, pickedAt),
    locate: (at) => {
      const place = cellUnder(at, plotRef.current);
      return place && place.row * count + place.column;
    },
    step: (from, key) =>
      matrixStep({
        rows: rows.length,
        columns: count,
        // In a right-to-left page the columns run from the right.
        rtl: plotRef.current !== null && getComputedStyle(plotRef.current).direction === "rtl",
      })(from, key),
    textAt: (at) => `${nameOf(at)}: ${textOf(at)}`,
    onPick: onPick && pick,
    place: keep,
  });
  const { active, index, show, hide } = cursor;
  useEffect(() => {
    connect({ show, hide });
  }, [connect, show, hide]);

  const place = useHeatmapPlace(plotRef, `${slot}-active`, active);
  const at = active === null ? null : placeOf(active);
  const longestOf = (names: readonly { label: string }[]) =>
    Math.max(...names.map(({ label }) => label.length));
  // A few columns get the room for their names, and scroll where there is none: without it every second one would go.
  const longest = count > 12 ? 0 : longestOf(columns);
  const needed = Math.max(
    showValues === "always" ? roomFor(letters) : 0,
    Math.min(6, roomFor(longest)),
  );
  const ratio = cellRatio ?? Math.max(1, round(needed / cellSizes[size]));

  const cells = (
    <MatrixCells
      slot={slot}
      rows={rows}
      columns={names}
      groups={columnGroups}
      cellAt={cellAt}
      mark={mark}
      showValues={showValues}
      cellRatio={ratio}
      least={longest > 12 ? 24 : Math.max(24, longest * 7)}
      totals={sums}
      active={at}
      picked={pickedAt < 0 ? null : placeOf(pickedAt)}
      follow={cursor.inUse && !cursor.byPointer}
      className={ownWay}
    />
  );
  return (
    <>
      <ChartFigurePlot slot={slot} label={label} cursor={cursor} plotRef={plotRef}>
        {ratio === "fill" ? (
          cells
        ) : (
          <div
            data-slot={`${slot}-room`}
            // Five columns in a wide card would otherwise be five huge squares.
            style={{
              maxWidth: `calc(min(33cqi, ${round(roomFor(longestOf(rows)))}rem) + ${round(
                count * (Math.max(cellSizes[size] * ratio, needed) + 0.125) + (sums?.rows ? 7 : 1),
              )}rem)`,
            }}
          >
            {cells}
          </div>
        )}
        {at && active !== null && place ? (
          <ChartTooltip
            {...place}
            title={rows[at.row]?.label}
            rows={[
              {
                label: columns[at.column]?.label ?? "",
                value: textOf(active),
                color: cellAt(at.row, at.column).fill,
                swatch: cellAt(at.row, at.column).missing ? undefined : "cell",
              },
            ]}
          />
        ) : null}
      </ChartFigurePlot>
      {onPick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={index === null ? hintLabel : nameOf(index)}
          actionLabel={index === null ? undefined : actionText(nameOf(index), index === pickedAt)}
          onAction={index === null ? undefined : () => pick(index)}
        />
      ) : null}
    </>
  );
}

/** The kinds with their letters, as they stand in the cells. */
function Kinds({
  categories,
  noValueLabel,
}: {
  categories: readonly HeatmapCategory[];
  noValueLabel: string | null;
}) {
  const swatch =
    "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.3)] px-1 leading-none [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]";
  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
      role="list"
      data-slot={`${slot}-legend`}
      className="flex min-w-0 list-none flex-wrap gap-x-4 gap-y-2 text-muted-foreground"
    >
      {categories.map(({ key, label, color, mark }, i) => {
        const { fill, text } = shadeOf(seriesStyle(i, color).color, 0);
        return (
          <li
            key={key}
            data-slot={`${slot}-category`}
            className="flex min-w-0 items-center gap-1.5"
          >
            <span
              aria-hidden="true"
              data-slot={`${slot}-swatch`}
              className={swatch}
              style={{ background: fill, color: text }}
            >
              {mark}
            </span>
            <span data-slot={`${slot}-category-label`} className="wrap-anywhere min-w-0">
              {label}
            </span>
          </li>
        );
      })}
      {noValueLabel === null ? null : (
        <li data-slot={`${slot}-category`} className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            data-slot={`${slot}-swatch`}
            className={`${swatch} border border-border ${noValueFill}`}
          />
          <span data-slot={`${slot}-category-label`} className="wrap-anywhere min-w-0">
            {noValueLabel}
          </span>
        </li>
      )}
    </ul>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function Heatmap(
  {
    data,
    index,
    idKey = index,
    series,
    scale,
    categories,
    mark = "cell",
    showValues = "auto",
    cellRatio,
    legend = true,
    rangeLabel,
    columnGroups,
    totals = "none",
    totalLabel = "Total",
    valueLabel,
    extremesLabel = "Highest: {highest} at {highestAt}. Lowest: {lowest} at {lowestAt}.",
    value,
    defaultValue,
    onValueChange,
    actionText = (name, picked) => `${picked ? "Deselect" : "Select"} ${name}`,
    hintLabel = "Point at a cell to select it",
    size = "md",
    format,
    locale: givenLocale,
    indexLabel,
    noValueLabel = "No data",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const view = useMemo(
    () =>
      readHeatmap(data, {
        index,
        idKey,
        keys: series.map(({ key }) => key),
        kinds: categories,
        scale,
        locale,
        format,
        valueLabel,
      }),
    [data, index, idKey, series, categories, scale, locale, format, valueLabel],
  );
  const { rows, values, kinds, sums, missing } = view;
  const pointer = useRef<Pick<ChartCursor, "show" | "hide"> | null>(null);
  // Both here and not in the plot, which goes while the data is away.
  const keep = useRef<string | null>(null);
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, undefined);
  const canPick = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const connect = useCallback((cursor: Pick<ChartCursor, "show" | "hide">) => {
    pointer.current = cursor;
  }, []);

  const summary = useMemo(() => {
    if (categories) {
      const all = kinds.flat();
      return categories
        .map(({ label }, i) => `${label}: ${all.filter((kind) => kind === i).length}`)
        .join(", ");
    }
    let [high, low] = [
      { value: Number.NEGATIVE_INFINITY, at: "" },
      { value: Number.POSITIVE_INFINITY, at: "" },
    ];
    let [highest, lowest] = ["", ""];
    values.forEach((list, row) => {
      list.forEach((value, column) => {
        if (value === null) return;
        const at = `${rows[row]?.label}, ${series[column]?.label}`;
        const text = view.textAt(row, column) ?? "";
        if (value > high.value) [high, highest] = [{ value, at }, text];
        if (value < low.value) [low, lowest] = [{ value, at }, text];
      });
    });
    return fillTemplate(extremesLabel, { highest, highestAt: high.at, lowest, lowestAt: low.at });
  }, [view, series, categories, kinds, values, rows, extremesLabel]);

  // A kind has no sum.
  const [ends, foot] = [
    !categories && (totals === "rows" || totals === "both"),
    !categories && (totals === "columns" || totals === "both"),
  ];
  const edges = view.scale.edges.filter(Number.isFinite);
  const edge = exactFormat(edges, locale, format);

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes={cellRatio === "fill" ? chartHeights[size] : undefined}
      empty={view.empty}
      summaryText={summary}
      table={{
        head: [
          indexLabel ?? index,
          ...series.map(({ label }) => label),
          ...(ends ? [totalLabel] : []),
        ],
        rows: rows.map(({ label }, row) => ({
          header: label,
          cells: [
            ...series.map((_, column) => view.textAt(row, column) ?? noValueLabel),
            ...(ends ? [sums.rows[row]?.text ?? noValueLabel] : []),
          ],
        })),
        foot: foot
          ? {
              header: totalLabel,
              cells: [
                ...sums.columns.map(({ text }) => text ?? noValueLabel),
                ...(ends ? [sums.all ?? noValueLabel] : []),
              ],
            }
          : undefined,
      }}
      handle={
        categories
          ? undefined
          : {
              label: props.label,
              rows: rows.map(({ label }) => label),
              values: series.map((_, column) => values.map((list) => list[column] ?? null)),
              visible: rows.map((_, row) => row),
              series: series.map(({ key, label }, i) => ({
                ...seriesStyle(i),
                key,
                label,
                index: i,
                hidden: false,
                dimmed: false,
                muted: false,
                axis: "start",
                swatch: "cell",
              })),
              show: (row) => pointer.current?.show(row * series.length),
              hide: () => pointer.current?.hide(),
            }
      }
    >
      <HeatmapPlot
        {...{ view, mark, size, cellRatio, columnGroups, noValueLabel, actionText, hintLabel }}
        {...{ picked, keep }}
        onPick={
          canPick
            ? (next, cell) => {
                setPicked(next);
                onValueChange?.(next, cell);
              }
            : undefined
        }
        label={props.label}
        columns={series}
        showValues={categories ? "always" : showValues}
        sums={
          ends || foot
            ? {
                label: totalLabel,
                rows: ends ? drawn(sums.rows) : undefined,
                columns: foot ? drawn(sums.columns) : undefined,
              }
            : undefined
        }
        connect={connect}
      />
      {legend ? (
        categories ? (
          <Kinds categories={categories} noValueLabel={missing ? noValueLabel : null} />
        ) : (
          <ChartScaleLegend
            slot={`${slot}-legend`}
            scale={view.scale}
            format={(value) => edge.format(value + 0)}
            noValue={missing}
            noValueLabel={noValueLabel}
            rangeLabel={rangeLabel}
          />
        )
      ) : null}
    </ChartFigure>
  );
});

/** A table of numbers as shades, to find busy and quiet spots at a glance. */
export const Heatmap = Chart as unknown as <T extends object>(
  props: HeatmapProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
