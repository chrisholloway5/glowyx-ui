"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactElement, type RefAttributes } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import {
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import { limitText } from "../../lib/limit-text.js";
import { measureScale } from "../../lib/measure-scale.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";

export interface BulletChartLabels {
  /** What stands for a range in the table's head. */
  range: string;
  /** The name of the second mark. */
  compare: string;
  /** Said after the name of a row where less is better. */
  lower: string;
  /** How many reach their target, of how many with a figure, and how many have a target and no figure. */
  summary: (reached: number, total: number, missing: number) => string;
}

export interface BulletChartOwnProps<T extends object = object>
  extends Omit<ChartFigureProps, "animate"> {
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T>;
  /** The field with the figure. */
  valueKey: NumericKey<T>;
  /** The field with its target. Default none. */
  targetKey?: NumericKey<T> | undefined;
  /** A field with the ends of the ranges of a row, such as `[low, middle, high]`. Up to five. Default none. */
  bandsKey?: (keyof T & string) | undefined;
  /** The same ends for every row. Default none. */
  bands?: readonly number[] | undefined;
  /** A field with a second figure, such as last year's, drawn thin. Default none. */
  compareKey?: NumericKey<T> | undefined;
  /** What the ranges mean, from the worst, one for each. Default "Poor", "Fair" and "Good". */
  bandLabels?: readonly string[] | undefined;
  /** Less is better: the good range comes first. Default false. */
  lowerIsBetter?: boolean | undefined;
  /** A field that says it for a row. Default none. */
  lowerIsBetterKey?: (keyof T & string) | undefined;
  /** Default "Actual". */
  valueLabel?: string | undefined;
  /** Default "Target". */
  targetLabel?: string | undefined;
  /** Each row on a scale of its own, or all on one. Default "own". */
  scale?: "own" | "shared" | undefined;
  /** Rows of bars, or columns. Default "horizontal". */
  orientation?: "horizontal" | "vertical" | undefined;
  /** A field with a second line under the name, such as the unit. Default none. */
  detailKey?: (keyof T & string) | undefined;
  /** A field with the `Intl.NumberFormatOptions` of a row. Default `format`. */
  formatKey?: (keyof T & string) | undefined;
  /** The other words. Default English. */
  labels?: Partial<BulletChartLabels> | undefined;
}

export type BulletChartProps<T extends object = object> = BulletChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<
  BulletChartOwnProps<object>,
  | "index"
  | "valueKey"
  | "targetKey"
  | "compareKey"
  | "bandsKey"
  | "lowerIsBetterKey"
  | "detailKey"
  | "formatKey"
> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    valueKey: string;
    targetKey?: string | undefined;
    compareKey?: string | undefined;
    bandsKey?: string | undefined;
    lowerIsBetterKey?: string | undefined;
    detailKey?: string | undefined;
    formatKey?: string | undefined;
  };

const slot = "bullet-chart";
const words: BulletChartLabels = {
  range: "Range",
  compare: "Before",
  lower: "lower is better",
  summary: (reached, total, missing) =>
    [
      total && `${reached} of ${total} ${total === 1 ? "reaches its" : "reach their"} target.`,
      missing && `${missing} ${missing === 1 ? "has" : "have"} no figure.`,
    ]
      .filter(Boolean)
      .join(" "),
};
/** How dark a range is, from the worst. The best is always the lightest. */
const shades = [
  "bg-muted-foreground/45",
  "bg-muted-foreground/36",
  "bg-muted-foreground/28",
  "bg-muted-foreground/21",
  "bg-muted-foreground/14",
];
const heights = { sm: "h-4", md: "h-6", lg: "h-8" } as const;
const widths = { sm: "w-3", md: "w-5", lg: "w-7" } as const;
const mark = "absolute [print-color-adjust:exact]";
const inked = "forced-colors:bg-[CanvasText]";

const field = (row: object, key = "") => (row as Record<string, unknown>)[key];
/** The one of a list that the range takes that is `rank` of `count` from the worst: the first, the last, and evenly between. */
const spread = <T,>(list: readonly T[], rank: number, count: number) =>
  list[count > 1 ? Math.round((rank / (count - 1)) * (list.length - 1)) : list.length - 1];

const Chart = forwardRef<HTMLElement, ErasedProps>(function BulletChart(
  {
    data,
    index,
    valueKey,
    targetKey,
    bandsKey,
    bands,
    compareKey,
    bandLabels = ["Poor", "Fair", "Good"],
    lowerIsBetter = false,
    lowerIsBetterKey,
    valueLabel = "Actual",
    targetLabel = "Target",
    scale = "own",
    orientation = "horizontal",
    detailKey,
    formatKey,
    labels: givenLabels,
    size = "md",
    format,
    locale: given,
    indexLabel,
    noValueLabel = "No data",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const labels = { ...words, ...givenLabels };
  const upright = orientation === "vertical";

  const read = data.map((row, i) => {
    const given = field(row, bandsKey);
    const ends = (Array.isArray(given) ? given : (bands ?? [])).filter(
      (end): end is number => typeof end === "number" && Number.isFinite(end),
    );
    return {
      row,
      // Two rows may have the same name.
      id: `${i}`,
      name: labelOf(row, index),
      value: readValue(row, valueKey),
      target: readValue(row, targetKey ?? ""),
      compare: readValue(row, compareKey ?? ""),
      ends: [...ends].sort((a, b) => a - b),
      lower: Boolean(field(row, lowerIsBetterKey) ?? lowerIsBetter),
    };
  });
  const reach = (rows: typeof read) => {
    const numbers = rows.flatMap((r) =>
      [r.value, r.target, r.compare, ...r.ends].filter((n): n is number => n !== null),
    );
    const max = Math.max(0, ...numbers);
    const min = Math.min(0, ...numbers);
    return { min, max: max > min ? max : min + 1 };
  };
  const shared = reach(read);

  const rows = read.map((r) => {
    const { min, max } = scale === "shared" ? shared : reach([r]);
    const count = r.ends.length;
    const zones = r.ends.map((end, i) => {
      const rank = r.lower ? count - 1 - i : i;
      return {
        // The last range goes on to the end of the scale.
        to: i === count - 1 ? max : end,
        label:
          (count > bandLabels.length ? bandLabels[rank] : spread(bandLabels, rank, count)) ?? "",
        tone: "neutral" as const,
        shade: spread(shades, rank, count),
      };
    });
    const measure = measureScale({ min, max, value: r.value, target: r.target, bands: zones });
    const own = field(r.row, formatKey) as Intl.NumberFormatOptions | undefined;
    const number = exactFormat([r.value, r.target, r.compare], locale, own ?? format);
    const write = (n: number | null) =>
      n === null ? null : limitText(n, [0, r.value, r.target, r.compare, ...r.ends], number);
    const detail = field(r.row, detailKey);
    // A figure on a border has reached it: where less is better that is the range below.
    const range = r.lower
      ? zones.find(({ to }) => r.value !== null && r.value <= to)
      : measure.band;
    return {
      ...r,
      measure,
      zones,
      detail: typeof detail === "string" ? detail : undefined,
      valueText: write(r.value) ?? noValueLabel,
      targetText: write(r.target),
      compareText: write(r.compare),
      rangeText: range?.label,
      comparedAt: r.compare === null ? null : (r.compare - min) / (max - min),
    };
  });
  const goals = rows.filter((r) => r.target !== null);
  const aimed = goals.filter((r) => r.value !== null);
  const met = aimed.filter((r) =>
    r.lower
      ? (r.value as number) <= (r.target as number)
      : (r.value as number) >= (r.target as number),
  );
  const ranged = rows.some((r) => r.ends.length > 0);

  const place = (from: number, to?: number) => ({
    [upright ? "bottom" : "insetInlineStart"]: `${round(from * 100)}%`,
    ...(to === undefined ? {} : { [upright ? "height" : "width"]: `${round((to - from) * 100)}%` }),
  });

  const drawing = (r: (typeof rows)[number]) => (
    <div
      data-slot={`${slot}-drawing`}
      className={cn(
        "relative",
        upright ? cn("h-40", widths[size]) : cn("w-full min-w-16", heights[size]),
      )}
    >
      {r.measure.bands.length === 0 ? (
        <span
          data-slot={`${slot}-band`}
          className={cn(mark, "inset-0 bg-muted forced-colors:border")}
        />
      ) : (
        r.measure.bands.map(({ start, end, band }) => (
          <span
            key={start}
            data-slot={`${slot}-band`}
            className={cn(
              mark,
              upright ? "inset-x-0" : "inset-y-0",
              "forced-colors:border forced-colors:border-[CanvasText]",
              r.zones.find((zone) => zone === band)?.shade,
            )}
            style={place(start, end)}
          />
        ))
      )}
      {r.measure.fraction === null ? null : (
        <span
          data-slot={`${slot}-value`}
          className={cn(mark, upright ? "inset-x-[30%]" : "inset-y-[30%]", "bg-primary", inked)}
          style={place(
            Math.min(r.measure.origin, r.measure.fraction),
            Math.max(r.measure.origin, r.measure.fraction),
          )}
        />
      )}
      {r.comparedAt === null ? null : (
        <span
          data-slot={`${slot}-compare`}
          className={cn(
            mark,
            "border-foreground border-dotted forced-colors:border-[CanvasText]",
            upright ? "inset-x-[10%] border-t-2" : "inset-y-[10%] border-s-2",
          )}
          style={place(r.comparedAt)}
        />
      )}
      {r.measure.target === null ? null : (
        <span
          data-slot={`${slot}-target`}
          className={cn(
            mark,
            "bg-foreground",
            inked,
            upright ? "inset-x-[10%] h-[3px] translate-y-1/2" : "inset-y-[10%] -ms-px w-[3px]",
          )}
          style={place(r.measure.target)}
        />
      )}
    </div>
  );

  const name = (r: (typeof rows)[number]) => (
    <>
      <bdi data-slot={`${slot}-name`} className="font-medium">
        {r.name}
      </bdi>
      {r.detail || r.lower ? (
        <span data-slot={`${slot}-detail`} className="block text-muted-foreground">
          <bdi>{[r.detail, r.lower ? labels.lower : ""].filter(Boolean).join(", ")}</bdi>
        </span>
      ) : null}
    </>
  );
  /** What the columns say, for the eye alone, where they have no room. */
  const note = (r: (typeof rows)[number], className?: string) => {
    const said = [
      r.targetText && `${targetLabel} ${r.targetText}`,
      r.rangeText,
      r.compareText && `${labels.compare} ${r.compareText}`,
    ].filter(Boolean);
    return said.length === 0 ? null : (
      <span
        data-slot={`${slot}-note`}
        className={cn("block wrap-anywhere text-muted-foreground tabular-nums", className)}
        suppressHydrationWarning
      >
        <bdi suppressHydrationWarning>{said.join(" · ")}</bdi>
      </span>
    );
  };
  const head = "pb-1 font-normal text-muted-foreground";
  const cell = "py-1.5 align-middle";
  const number = cn(cell, "ps-3 text-end tabular-nums");
  // In a narrow place these columns are for a screen reader, and the eye has the line below the bar.
  const extra = "@max-md:sr-only";
  const extras = [
    { key: "target", head: targetLabel, shown: targetKey !== undefined },
    { key: "range", head: labels.range, shown: ranged },
    { key: "compare", head: labels.compare, shown: compareKey !== undefined },
  ].filter((e) => e.shown);

  const key = (sample: string, text: string) => (
    <span data-slot={`${slot}-key-item`} className="flex min-w-0 items-center gap-1.5">
      <span data-slot={`${slot}-key-sample`} className={cn("shrink-0", sample)} />
      <span data-slot={`${slot}-key-text`} className="min-w-0 wrap-anywhere">
        {text}
      </span>
    </span>
  );

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      // A table has no width that its bars could ask for: in a row that doesn't stretch they would be 0 wide.
      classes="w-full"
      empty={rows.length === 0}
      summaryText={
        goals.length > 0
          ? labels.summary(met.length, aimed.length, goals.length - aimed.length)
          : undefined
      }
    >
      {upright ? (
        <div
          data-slot={`${slot}-columns`}
          aria-hidden="true"
          className="flex flex-wrap justify-center gap-4"
        >
          {rows.map((r) => (
            <div
              key={r.id}
              data-slot={`${slot}-column`}
              className="flex w-24 min-w-0 flex-col items-center gap-1 text-center wrap-anywhere"
            >
              <span data-slot={`${slot}-figure`} className="tabular-nums" suppressHydrationWarning>
                {r.valueText}
              </span>
              {drawing(r)}
              <span data-slot={`${slot}-caption-name`} className="min-w-0 max-w-full">
                {name(r)}
                {note(r)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      <div data-slot={`${slot}-rows`} className={cn("min-w-0", upright && "sr-only")}>
        <table data-slot={`${slot}-values`} className="w-full border-collapse text-start">
          <caption data-slot={`${slot}-title`} className="sr-only">
            {props.label}
          </caption>
          <thead>
            <tr>
              <th
                data-slot={`${slot}-head-name`}
                scope="col"
                className={cn(head, "pe-3 text-start")}
              >
                {indexLabel ?? index}
              </th>
              {upright ? null : (
                <td data-slot={`${slot}-head-drawing`} aria-hidden="true" className="w-full" />
              )}
              <th
                data-slot={`${slot}-head-value`}
                scope="col"
                className={cn(head, "ps-3 text-end")}
              >
                {valueLabel}
              </th>
              {extras.map((e) => (
                <th
                  data-slot={`${slot}-head-${e.key}`}
                  key={e.key}
                  scope="col"
                  className={cn(head, "ps-3 text-end", "@max-md:p-0")}
                >
                  <span data-slot={`${slot}-head`} className={extra}>
                    {e.head}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} data-slot={`${slot}-row`}>
                <th
                  data-slot={`${slot}-row-name`}
                  scope="row"
                  className={cn(cell, "pe-3 text-start font-normal")}
                >
                  {/* The bars ask for all the width: a name keeps its own, up to a share of the chart. */}
                  <span
                    data-slot={`${slot}-row-name-text`}
                    className="block w-max max-w-[min(10rem,30cqi)] wrap-anywhere"
                  >
                    {name(r)}
                  </span>
                </th>
                {upright ? null : (
                  <td data-slot={`${slot}-cell-drawing`} aria-hidden="true" className={cell}>
                    {drawing(r)}
                    {note(r, "mt-1 @md:hidden")}
                  </td>
                )}
                <td data-slot={`${slot}-cell-value`} className={number} suppressHydrationWarning>
                  <bdi suppressHydrationWarning>{r.valueText}</bdi>
                </td>
                {extras.map((e) => (
                  <td
                    data-slot={`${slot}-cell-${e.key}`}
                    key={e.key}
                    className={cn(number, "@max-md:p-0")}
                    suppressHydrationWarning
                  >
                    <span data-slot={`${slot}-${e.key}-text`} className={extra}>
                      <bdi suppressHydrationWarning>
                        {(e.key === "target"
                          ? r.targetText
                          : e.key === "range"
                            ? r.rangeText
                            : r.compareText) ?? noValueLabel}
                      </bdi>
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {targetKey !== undefined || compareKey !== undefined ? (
        <div
          data-slot={`${slot}-key`}
          aria-hidden="true"
          className={cn(
            "flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-muted-foreground",
            upright && "justify-center",
          )}
        >
          {/* The samples lie or stand as the marks do. */}
          {targetKey === undefined
            ? null
            : key(cn(upright ? "h-[3px] w-3" : "h-3 w-[3px]", "bg-foreground", inked), targetLabel)}
          {compareKey === undefined
            ? null
            : key(
                cn(
                  upright ? "w-3 border-t-2" : "h-3 border-s-2",
                  "border-foreground border-dotted forced-colors:border-[CanvasText]",
                ),
                labels.compare,
              )}
        </div>
      ) : null}
    </ChartFigure>
  );
});

/** Figures against their targets and ranges, one compact row each. */
export const BulletChart = Chart as unknown as <T extends object>(
  props: BulletChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
