"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { seriesStyle, shadeOf } from "../../lib/chart-marks.js";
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
import { isDrawn, readSlices, sliceColors, writeShares } from "../../lib/pie-chart-layout.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegendItem } from "./chart-legend.js";

export interface ShareBarOwnProps<T extends object = object>
  extends Omit<ChartFigureProps, "size"> {
  /** One row for each part, drawn along the line in this order. */
  data: readonly T[];
  /** The field that names the parts. */
  index: LabelKey<T>;
  /** The number field, and its header in a table. */
  series: Omit<ChartSeries<NumericKey<T>>, "color">;
  /** The whole, where the parts don't fill it: what is left has a place of its own. Default the sum of the parts. */
  total?: number | undefined;
  /** Names what is left of `total`. Default "Free". */
  restLabel?: string | undefined;
  /** What stands below when the parts are more than `total`, with a place for {value}. Default "{value} over". */
  overLabel?: string | undefined;
  /** A colour for each row of `data`, in order. A shorter list goes to the parts as drawn, and starts again. */
  colors?: readonly string[] | undefined;
  /** 6, 12 or 32px high. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** The names with their numbers in a row that wraps, or below each other. "none" leaves them to you. Default "inline". */
  legend?: "inline" | "table" | "none" | undefined;
  /** Writes the shares on the parts that are wide enough, at size "lg". Default false. */
  labels?: boolean | undefined;
  /** Whether parts differ by pattern as well as by colour. In forced colours they always do. Default false. */
  patterns?: boolean | undefined;
  /** How many parts to draw before the rest, the smallest, merge into Other. A single one left keeps its name. Default 5. */
  maxSegments?: number | undefined;
  /** Default "Other". */
  otherLabel?: string | undefined;
  /** The picked part, by its text in the index field or by `idKey`. With it or `onValueChange` the names are buttons. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked part, and with null when it is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The field that tells parts apart, where two have the same name. Default the index field. */
  idKey?: LabelKey<T> | undefined;
  /** Header of the shares in a table. Default "Share". */
  shareLabel?: string | undefined;
  /** The summary for screen readers, with places for {name} and {share}. Default "{name} is the largest with {share}.". */
  largestLabel?: string | undefined;
}

export type ShareBarProps<T extends object = object> = ShareBarOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<ShareBarOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: Omit<ChartSeries, "color">;
    idKey?: string | undefined;
  };

const slot = "share-bar";
const heights = {
  sm: "h-(--glowyx-share-bar-height,--spacing(1.5)) rounded-(--glowyx-share-bar-radius,calc(infinity*1px))",
  md: "h-(--glowyx-share-bar-height,--spacing(3)) rounded-(--glowyx-share-bar-radius,calc(infinity*1px))",
  lg: "h-(--glowyx-share-bar-height,--spacing(8)) rounded-(--glowyx-share-bar-radius,--theme(--radius-md))",
} as const;
/** The place of what is left: no row of the data has it. */
const REST = -2;
/** Less than this part of the whole is the noise of adding up. */
const NOISE = 1e-9;

/** Plain colour for plain parts. The patterns come back where there are no colours. */
const plain = "not-forced-colors:bg-(--chart-color) not-forced-colors:bg-none";
const plainSwatches =
  "not-forced-colors:[&_[data-slot=chart-swatch]]:bg-(--chart-color) not-forced-colors:[&_[data-slot=chart-swatch]]:bg-none";
/** The outer ends are round in the parts too: cut off by the track alone, an outline would be open there. */
const ends = "first:rounded-s-[inherit] last:rounded-e-[inherit]";
const restClasses = "bg-muted forced-colors:border forced-colors:border-[CanvasText]";

const Chart = forwardRef<HTMLElement, ErasedProps>(function ShareBar(
  {
    data,
    index,
    series,
    total,
    restLabel = "Free",
    overLabel = "{value} over",
    colors,
    size = "md",
    legend = "inline",
    labels = false,
    patterns = false,
    maxSegments = 5,
    otherLabel = "Other",
    value,
    defaultValue,
    onValueChange,
    idKey = index,
    shareLabel = "Share",
    largestLabel = "{name} is the largest with {share}.",
    format,
    locale: givenLocale,
    indexLabel = index,
    noValueLabel = "No data",
    emptyLabel = "No data",
    loading = false,
    loadingLabel = "Loading",
    animate,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const { given, rows, slices, values, sum } = readSlices(data, {
    index,
    idKey,
    key: series.key,
    sort: "data",
    max: maxSegments,
    other: otherLabel,
  });
  const whole = total !== undefined && total >= 0 ? total : sum;
  const left = whole - sum > whole * NOISE ? whole - sum : 0;
  const over = sum - whole > sum * NOISE ? sum - whole : 0;

  const number = exactFormat([...values, left, over], locale, format);
  const written = writeShares(left ? [...values, left] : values, locale);
  const palette = sliceColors(slices, data.length, colors);
  const nothing = new Intl.NumberFormat(locale, { style: "percent" }).format(0);

  const [own, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const canPick =
    legend !== "none" &&
    (value !== undefined || defaultValue !== undefined || onValueChange !== undefined);
  const picked = canPick ? own : null;
  const pick = (id: string) => setPicked(id === picked ? null : id);
  /** The part that a pointer in the legend or a Chart Panel around the chart means, by its row. */
  const [shown, setShown] = useState<number | null>(null);
  const front = [shown, slices.find(({ id }) => id === picked)?.row].find((row) =>
    slices.some((slice) => slice.row === row),
  );

  const barRef = useRef<HTMLDivElement>(null);
  const motion = useChartMotion([[...values, left]], {
    ref: barRef,
    series: [series.key],
    keys: [...slices.map(({ row }) => String(row)), "rest"],
    animate,
  });
  const drawn = motion.values[0] as readonly number[];
  const full = drawn.reduce((all, each) => all + each, 0);
  // The shares are what each part grows by from nothing, and none gets under its least width: the others then share
  // what is left, without a script.
  const grow = (at: number) => ({
    flexGrow: full > 0 ? round((drawn[at] as number) / full) * 100 : 100,
  });

  /** What the legend lists: every row, those of nothing too, and what is left. */
  const entries = [
    ...rows.map(({ row, id, name, value: each }) => {
      const at = slices.findIndex((slice) => slice.row === row);
      return {
        row,
        id,
        name,
        at,
        text: each === null ? noValueLabel : number.format(each),
        share: at >= 0 ? (written[at] as string) : each === 0 ? nothing : "",
      };
    }),
    ...(left
      ? [
          {
            row: REST,
            id: "",
            name: restLabel,
            at: REST,
            text: number.format(left),
            share: written[values.length] as string,
          },
        ]
      : []),
  ];
  const nameOf = ({ row, id, name, at }: (typeof entries)[number]) => {
    if (at >= 0) {
      return (
        <ChartLegendItem
          item={{ key: String(row), label: name, color: palette[at] }}
          index={at}
          swatch="bar"
          pressed={id === picked}
          onPress={canPick ? () => pick(id) : undefined}
          onHover={(key) => setShown(key === null ? null : row)}
        />
      );
    }
    return (
      <span
        data-slot={`${slot}-name`}
        // As high as the names that are buttons.
        className={cn("flex min-w-0 items-center gap-1.5", canPick && "min-h-6")}
      >
        <span
          data-slot={`${slot}-swatch`}
          aria-hidden="true"
          className={cn(
            "size-2.5 shrink-0 rounded-[calc(var(--radius)/4)] [print-color-adjust:exact]",
            row === REST && "bg-muted inset-ring inset-ring-border forced-colors:border",
          )}
        />
        <span data-slot={`${slot}-text`} className="wrap-anywhere min-w-0">
          {name}
        </span>
      </span>
    );
  };

  const empty = entries.length === 0;
  const excess = over ? fillTemplate(overLabel, { value: number.format(over) }) : "";
  const largest = values.indexOf(Math.max(...values));
  const summary = [
    slices[largest] &&
      fillTemplate(largestLabel, {
        name: slices[largest].name,
        share: written[largest] as string,
      }),
  ].join("");
  const heads = [indexLabel, series.label, shareLabel];

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes="gap-2.5"
      // A box with words would be many times as high as the bar. The track stands for it here.
      empty={false}
      loading={loading}
      summaryText={summary || undefined}
      table={
        legend === "none" && !empty
          ? {
              head: heads,
              rows: entries.map(({ name, text, share }) => ({
                header: name,
                cells: [text, share],
              })),
            }
          : undefined
      }
      handle={
        empty
          ? undefined
          : {
              label: props.label,
              rows: data.map((each) => labelOf(each, index)),
              values: [data.map((each) => readValue(each, series.key))],
              visible: given.filter(isDrawn).map(({ row }) => row),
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
              // A row that was merged is part of the last one.
              show: (row) =>
                setShown(
                  (slices.find((slice) => slice.row === row) ?? slices[slices.length - 1])?.row ??
                    null,
                ),
              hide: () => setShown(null),
            }
      }
    >
      <div
        ref={barRef}
        data-slot={`${slot}-track`}
        aria-hidden="true"
        className={cn(
          "flex min-w-0 shrink-0 gap-(--glowyx-share-bar-gap,--spacing(0.5)) overflow-hidden",
          heights[size],
          loading && empty && "animate-pulse motion-reduce:animate-none",
        )}
        style={motion.reveal < 1 ? { width: `${round(motion.reveal * 100)}%` } : undefined}
      >
        {slices.map(({ row, id }, i) => {
          const color = palette[i] as string;
          const dimmed = front !== undefined && front !== row;
          return (
            // biome-ignore lint/a11y/noStaticElementInteractions: a shortcut for a pointer; the names are the buttons
            // biome-ignore lint/a11y/useKeyWithClickEvents: the same
            <span
              key={row}
              data-slot={`${slot}-part`}
              data-dimmed={dimmed ? "" : undefined}
              className={cn(
                "@container relative flex min-w-1 basis-0 items-center justify-center overflow-hidden",
                ends,
                canPick && "cursor-(--glowyx-cursor-action,pointer)",
              )}
              style={grow(i)}
              onClick={canPick ? () => pick(id) : undefined}
            >
              <span
                data-slot={`${slot}-fill`}
                // A layer of its own: what fades is the colour, never the share that stands on it.
                className={cn(
                  "absolute inset-0 rounded-[inherit] transition-opacity duration-150 [print-color-adjust:exact] motion-reduce:transition-none",
                  seriesStyle(i).fill,
                  !patterns && plain,
                )}
                style={{ ...colorOf(color), ...(dimmed ? { opacity: 0.35 } : {}) }}
              />
              {labels && size === "lg" ? (
                <bdi
                  data-slot={`${slot}-label`}
                  className={cn(
                    "relative hidden whitespace-nowrap font-medium text-(--chart-text) tabular-nums @min-[2.75rem]:block forced-colors:rounded-sm forced-colors:bg-[Canvas] forced-colors:px-1 forced-colors:text-[CanvasText]",
                    patterns && "rounded-sm bg-card px-1",
                  )}
                  style={
                    {
                      // A part that fades is hardly darker or lighter than the card.
                      "--chart-text":
                        patterns || dimmed ? "var(--card-foreground)" : shadeOf(color, 0).text,
                    } as CSSProperties
                  }
                  suppressHydrationWarning
                >
                  {written[i]}
                </bdi>
              ) : null}
            </span>
          );
        })}
        {left || slices.length === 0 ? (
          <span
            data-slot={`${slot}-rest`}
            className={cn("min-w-1 basis-0 [print-color-adjust:exact]", ends, restClasses)}
            style={grow(values.length)}
          />
        ) : null}
        {over ? (
          <span
            data-slot={`${slot}-excess`}
            className="w-1.5 shrink-0 bg-destructive [print-color-adjust:exact] forced-colors:bg-[Highlight]"
          />
        ) : null}
      </div>
      {legend === "none" || empty ? null : legend === "table" ? (
        <table
          data-slot={`${slot}-legend`}
          className={cn("w-full border-collapse", !patterns && plainSwatches)}
        >
          <thead>
            <tr>
              {heads.map((text, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a header is its column, and two may say the same
                <th key={i} scope="col" data-slot={`${slot}-head`} className="p-0">
                  <span data-slot={`${slot}-head-text`} className="sr-only">
                    {text}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.row}>
                <th
                  scope="row"
                  data-slot={`${slot}-row-name`}
                  className="w-full min-w-0 py-0.5 pe-4 text-start font-normal"
                >
                  {nameOf(entry)}
                </th>
                <td
                  data-slot={`${slot}-value`}
                  className="whitespace-nowrap py-0.5 text-end tabular-nums"
                >
                  <bdi suppressHydrationWarning>{entry.text}</bdi>
                </td>
                <td
                  data-slot={`${slot}-share`}
                  className="whitespace-nowrap py-0.5 ps-4 text-end text-muted-foreground tabular-nums"
                >
                  <bdi suppressHydrationWarning>{entry.share}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul
          // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
          role="list"
          data-slot={`${slot}-legend`}
          className={cn(
            "flex min-w-0 list-none flex-wrap items-center gap-x-4 gap-y-1",
            !patterns && plainSwatches,
          )}
        >
          {entries.map((entry) => (
            <li
              key={entry.row}
              data-slot={`${slot}-item`}
              className="flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5"
            >
              {nameOf(entry)}{" "}
              <span
                data-slot={`${slot}-value`}
                className="wrap-anywhere min-w-0 text-muted-foreground tabular-nums"
              >
                <bdi suppressHydrationWarning>{entry.text}</bdi>
                {entry.share ? (
                  <>
                    {", "}
                    <bdi suppressHydrationWarning>{entry.share}</bdi>
                  </>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      )}
      {excess ? (
        <p
          data-slot={`${slot}-over`}
          className={cn("font-medium text-destructive", legend === "none" && "sr-only")}
          suppressHydrationWarning
        >
          {excess}
        </p>
      ) : null}
      {empty ? (
        <p
          data-slot={`${slot}-empty`}
          className={cn("text-muted-foreground", (loading || legend === "none") && "sr-only")}
        >
          {loading ? loadingLabel : emptyLabel}
        </p>
      ) : null}
    </ChartFigure>
  );
});

/** The parts of a whole on one line, with what is left of it: storage used, a budget, a vote. */
export const ShareBar = Chart as unknown as <T extends object>(
  props: ShareBarProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
