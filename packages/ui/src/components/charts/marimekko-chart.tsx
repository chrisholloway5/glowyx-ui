"use client";

import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useMemo,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useActivePlace } from "../../hooks/use-active-place.js";
import { useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  tickTexts,
} from "../../lib/chart-utils.js";
import { type MarimekkoPart, marimekkoLayout } from "../../lib/marimekko-layout.js";
import { matrixStep } from "../../lib/mark-steps.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { MarimekkoTiles } from "./marimekko-tiles.js";
import { MarkAction } from "./mark-action.js";

/** One part of one column, with its numbers as they are written. */
export interface MarimekkoTile {
  /** The name of its column, and the label of its series. */
  column: string;
  part: string;
  value: number;
  /** The value as `format` writes it. */
  text: string;
  /** Its share of its column, and of everything, such as "25%". */
  share: string;
  total: string;
  /** The share of the whole width that its column has. "" where all are equally wide. */
  columnShare: string;
}

export interface MarimekkoChartOwnProps<T extends object = object>
  extends Omit<ChartFigureProps, "animate"> {
  /** One row for each column. */
  data: readonly T[];
  /** The field that names the columns. */
  index: LabelKey<T>;
  /** The number fields that split each column. The first one lies at the base. */
  series: readonly ChartSeries<NumericKey<T>>[];
  /** The field with a column's width. Default the sum of its parts, and with `heights="value"` all are equally wide. */
  widthKey?: NumericKey<T> | undefined;
  /** Every column at full height, as shares, or as high as its values are. Default "share". */
  heights?: "share" | "value" | undefined;
  /** What is written in the parts, where it fits. Default what the heights show. */
  showValues?: "share" | "value" | "none" | undefined;
  /** Standing columns, or rows. "auto" has rows in a plot under 28rem. Default "auto". */
  orientation?: "vertical" | "horizontal" | "auto" | undefined;
  /** Pixels between two columns. Default 2. */
  columnGap?: number | undefined;
  /** Whether the series are named above. Default true. */
  legend?: boolean | undefined;
  /** The picked part as "column:series", by the column's name and the key. With it or `onValueChange` parts can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked part, and with null when it is pressed again. */
  onValueChange?: ((value: string | null, tile: MarimekkoTile | null) => void) | undefined;
  /** What a part is called, with places for {part} and {column}. Default "{part}, {column}". */
  tileLabel?: string | undefined;
  /** With places for {share} and {column}. Default "{share} of {column}". */
  ofColumnLabel?: string | undefined;
  /** With a place for {share}. Default "{share} of all". */
  ofAllLabel?: string | undefined;
  /** What the slider says. Default "Phones, 40% of all; Brand B: 25% of Phones, 10% of all". */
  tileText?: ((tile: MarimekkoTile) => string) | undefined;
  /** Header in the table. Default "Share of all". */
  shareLabel?: string | undefined;
  /** Names the numbers of `widthKey` in tooltip and table. Default the field's name. */
  widthLabel?: string | undefined;
  /** In the table, after a number below zero, which has no area. Default "not drawn". */
  notDrawnLabel?: string | undefined;
  /**
   * The summary for screen readers, with places for {column}, {share}, {part}, {at}, {value} and {total}. Default "Widest:
   * {column}, {share} of all. Largest part: {part} in {at}, {total} of all."
   */
  largestLabel?: string | undefined;
  /** The button below. Default "Select {name}" and "Deselect {name}". */
  actionText?: ((name: string, picked: boolean) => string) | undefined;
  /** What stands there before a part was pointed at. Default "Point at a part to select it". */
  hintLabel?: string | undefined;
}

export type MarimekkoChartProps<T extends object = object> = MarimekkoChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<MarimekkoChartOwnProps<object>, "index" | "series" | "widthKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly ChartSeries[];
    widthKey?: string | undefined;
  };

const slot = "marimekko-chart";

/** The plot asks for so much, and a height in `className` still wins. */
const heightsOf = {
  sm: "[&>[data-slot=marimekko-chart-plot]]:basis-44",
  md: "[&>[data-slot=marimekko-chart-plot]]:basis-72",
  lg: "[&>[data-slot=marimekko-chart-plot]]:basis-104",
} as const;

const Chart = forwardRef<HTMLElement, ErasedProps>(function MarimekkoChart(
  {
    data,
    index,
    series,
    widthKey,
    heights = "share",
    showValues = heights,
    orientation = "auto",
    columnGap = 2,
    legend = true,
    value: givenValue,
    defaultValue,
    onValueChange,
    tileLabel = "{part}, {column}",
    ofColumnLabel = "{share} of {column}",
    ofAllLabel = "{share} of all",
    tileText,
    shareLabel = "Share of all",
    widthLabel = widthKey ?? "",
    notDrawnLabel = "not drawn",
    largestLabel,
    actionText = (name, picked) => `${picked ? "Deselect" : "Select"} ${name}`,
    hintLabel = "Point at a part to select it",
    size = "md",
    format,
    locale: givenLocale,
    indexLabel = index,
    noValueLabel = "No data",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const view = useMemo(() => {
    const values = series.map(({ key }) => data.map((row) => readValue(row, key)));
    const sizes = widthKey ? data.map((row) => readValue(row, widthKey)) : undefined;
    const { columns, ticks } = marimekkoLayout(values, data.length, sizes, heights);
    return {
      names: data.map((row) => labelOf(row, index)),
      values,
      sizes,
      columns,
      ticks,
      parts: columns.flatMap(({ parts }) => parts),
    };
  }, [data, index, series, widthKey, heights]);
  const { names, values, sizes, columns, ticks, parts } = view;

  const shares = heights === "share";
  /** Equally wide columns are a share of nothing. */
  const hasWidths = shares || widthKey !== undefined;
  const number = exactFormat(values.flat(), locale, format);
  const sizeFormat = exactFormat(sizes ?? [], locale);
  const whole = new Intl.NumberFormat(locale, { style: "percent" });
  const fine = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  /** What the chart itself writes: whole numbers, but never a 0% for what is there, or 100% for what isn't all. */
  const short = (share: number) => (share < 0.01 || share > 0.99 ? fine : whole).format(share);
  const nameAt = (column: number) => names[column] as string;
  const ofAll = (share: string) => fillTemplate(ofAllLabel, { share });

  const tileOf = ({ series: s, column, value, share, total }: MarimekkoPart): MarimekkoTile => ({
    column: nameAt(column),
    part: series[s]?.label as string,
    value,
    text: number.format(value),
    share: fine.format(share),
    total: fine.format(total),
    columnShare: hasWidths ? fine.format(columns[column]?.share ?? 0) : "",
  });
  const ofColumn = ({ share, column }: MarimekkoTile) =>
    fillTemplate(ofColumnLabel, { share, column });
  const nameOf = (part: MarimekkoPart) =>
    fillTemplate(tileLabel, {
      part: series[part.series]?.label as string,
      column: nameAt(part.column),
    });
  const textOf = (tile: MarimekkoTile) =>
    `${tile.column}${tile.columnShare && `, ${ofAll(tile.columnShare)}`}; ${tile.part}: ${
      shares ? `${ofColumn(tile)}, ${ofAll(tile.total)}` : tile.text
    }`;

  const idOf = (part: MarimekkoPart) => `${nameAt(part.column)}:${series[part.series]?.key}`;
  const [picked, setPicked] = useOwnState(givenValue, defaultValue ?? null, undefined);
  const canPick =
    givenValue !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const pick = (part: MarimekkoPart) => {
    const next = idOf(part) === picked ? null : idOf(part);
    setPicked(next);
    onValueChange?.(next, next === null ? null : tileOf(part));
  };
  const pickedPart = picked === null ? undefined : parts.find((part) => idOf(part) === picked);

  const plotRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const cursor = useChartCursor({
    items: parts.map(idOf),
    plotRef,
    start: pickedPart ? parts.indexOf(pickedPart) : 0,
    locate: (pointer) => {
      const tile = pointer.element()?.closest<HTMLElement>("[data-tile]");
      return tile && areaRef.current?.contains(tile) ? Number(tile.dataset.tile) : null;
    },
    step: (from, key) => {
      const area = areaRef.current;
      const turned = area && getComputedStyle(area).getPropertyValue("--turned").trim() === "1";
      const [rows, across] = turned ? [data.length, series.length] : [series.length, data.length];
      return matrixStep({
        rows,
        columns: across,
        places: parts.map(({ series: s, column }) =>
          turned ? column * across + s : (rows - 1 - s) * across + column,
        ),
        filled: () => true,
      })(from, key);
    },
    textAt: (i) => {
      const tile = tileOf(parts[i] as MarimekkoPart);
      return tileText?.(tile) ?? textOf(tile);
    },
    onPick: canPick ? (i) => pick(parts[i] as MarimekkoPart) : undefined,
  });
  const active = cursor.active === null ? undefined : parts[cursor.active];
  const last = cursor.index === null ? undefined : parts[cursor.index];
  const place = useActivePlace(plotRef, `${slot}-active`, cursor.active);

  /** The key that the pointer is on in the legend. */
  const [named, setNamed] = useState<string | null>(null);
  const lit = active ? active.series : series.findIndex(({ key }) => key === named);

  const widest = columns.reduce(
    (most, column, i) => (column.share > (columns[most]?.share ?? 0) ? i : most),
    0,
  );
  const largest = [...parts].sort((a, b) => (shares ? b.total - a.total : b.value - a.value))[0];
  const tile = active && tileOf(active);

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes={heightsOf[size]}
      empty={parts.length === 0}
      summaryText={
        largest &&
        fillTemplate(
          largestLabel ??
            `${hasWidths ? "Widest: {column}, {share} of all. " : ""}${
              shares
                ? "Largest part: {part} in {at}, {total} of all."
                : "Highest part: {part} in {at}, {value}."
            }`,
          {
            column: nameAt(widest),
            share: fine.format(columns[widest]?.share ?? 0),
            part: tileOf(largest).part,
            at: nameAt(largest.column),
            value: number.format(largest.value),
            total: fine.format(largest.total),
          },
        )
      }
      table={{
        head: [
          indexLabel,
          ...(hasWidths ? [shareLabel] : []),
          ...(widthKey ? [widthLabel] : []),
          ...series.map(({ label }) => label),
        ],
        rows: columns.map((column, i) => {
          const say = (n: number | null | undefined, text: (n: number) => string) =>
            n === null || n === undefined
              ? noValueLabel
              : n < 0
                ? `${text(n)} (${notDrawnLabel})`
                : text(n);
          return {
            header: nameAt(i),
            cells: [
              ...(hasWidths ? [fine.format(column.share)] : []),
              ...(sizes ? [say(sizes[i], sizeFormat.format)] : []),
              ...values.map((list, s) => {
                const part = column.parts.find((one) => one.series === s);
                const written = say(list[i], number.format);
                if (!part || !shares) return written;
                const { share, total } = tileOf(part);
                return `${written} (${share}, ${ofAll(total)})`;
              }),
            ],
          };
        }),
      }}
      handle={{
        label: props.label,
        rows: names,
        values,
        visible: names.map((_, i) => i),
        series: series.map(({ key, label, color }, i) => ({
          ...seriesStyle(i, color),
          key,
          label,
          index: i,
          hidden: false,
          dimmed: false,
          muted: false,
          axis: "start",
          swatch: "bar",
        })),
        show: (row) => cursor.show(parts.findIndex(({ column }) => column === row)),
        hide: cursor.hide,
      }}
    >
      {legend ? <ChartLegend series={series} swatch="bar" onItemHover={setNamed} /> : null}
      <ChartFigurePlot slot={slot} label={props.label} cursor={cursor} plotRef={plotRef}>
        <MarimekkoTiles
          {...{ slot, columns, names, series, areaRef, lit, active }}
          way={orientation}
          gap={columnGap}
          picked={pickedPart}
          textAt={
            showValues === "none"
              ? undefined
              : ({ value, share }) => (showValues === "value" ? number.format(value) : short(share))
          }
          shares={hasWidths ? columns.map(({ share }) => short(share)) : []}
          ticks={
            shares ? ticks.map((tick) => whole.format(tick)) : tickTexts(ticks, locale, format)
          }
          below={!shares}
        />
        {active && tile && place ? (
          <ChartTooltip
            {...place}
            title={tile.column}
            rows={[
              {
                label: tile.part,
                value: tile.text,
                color: seriesStyle(active.series, series[active.series]?.color).color,
                swatch: "bar",
                index: active.series,
              },
              ...(sizes
                ? [{ label: widthLabel, value: sizeFormat.format(sizes[active.column] ?? 0) }]
                : []),
            ]}
            note={shares ? `${ofColumn(tile)} · ${ofAll(tile.total)}` : undefined}
          />
        ) : null}
      </ChartFigurePlot>
      {canPick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={last ? nameOf(last) : hintLabel}
          actionLabel={last ? actionText(nameOf(last), last === pickedPart) : undefined}
          onAction={last ? () => pick(last) : undefined}
        />
      ) : null}
    </ChartFigure>
  );
});

/** Shares inside columns whose width shows how big each column is. */
export const MarimekkoChart = Chart as unknown as <T extends object>(
  props: MarimekkoChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
