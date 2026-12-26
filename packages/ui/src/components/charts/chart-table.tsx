"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useId,
  useState,
} from "react";
import type { ChartSwatchKind } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import type { IndexScaleKind } from "../../lib/chart-scales.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { formatTime, readTime, type TimeValue, timeUnit } from "../../lib/chart-time.js";
import {
  colorOf,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
  valueFormat,
} from "../../lib/chart-utils.js";
import { Button } from "../ui/button.js";
import { Pagination } from "../ui/pagination.js";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
} from "../ui/table.js";
import { ChartSwatch } from "./chart-legend.js";

export interface ChartTableSeries<K extends string = string> {
  key: K;
  label: string;
  /** Any CSS colour. Default the chart colour of its place. */
  color?: string | undefined;
  format?: Intl.NumberFormatOptions | undefined;
}

/** The words of a table, for another language. */
export interface ChartTableText {
  /** Default "Total" and "Mean". */
  sum: string;
  mean: string;
  /** Default "Previous" and "Next". */
  previous: string;
  next: string;
  /** Names the two buttons as a group. Default "Pages". */
  pages: string;
  /** Default "{from} to {to} of {count}". */
  shown: string;
}

const english: ChartTableText = {
  sum: "Total",
  mean: "Mean",
  previous: "Previous",
  next: "Next",
  pages: "Pages",
  shown: "{from} to {to} of {count}",
};

export interface ChartTableOwnProps<T extends object = object> {
  /** The rows, as the chart has them. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  /** The columns, as the chart has them. */
  series: readonly ChartTableSeries<NumericKey<T>>[];
  /** The table's caption, and its name. */
  label: string;
  /** Whether the caption shows. Default false: a heading or a tab around it often says the same. */
  showLabel?: boolean | undefined;
  /** "time" writes the index as dates, and sorts by them. Default "label". */
  indexScale?: Exclude<IndexScaleKind, "number"> | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  /** Default the visitor's; on the server and in the first paint US English. */
  locale?: Intl.LocalesArgument | undefined;
  /** For dates. Default "UTC". */
  timeZone?: string | undefined;
  /** Header of the first column. Default the index field's name. */
  indexLabel?: string | undefined;
  /** Default "No data". */
  noValueLabel?: string | undefined;
  /** A last row with the sum or the mean of the values there are. Default "none". */
  total?: "none" | "sum" | "mean" | undefined;
  /** Draws a bar behind each number, all of a column to one scale. Default false. */
  bars?: boolean | undefined;
  /** The sample before each header, as the chart draws it. Default "bar". */
  swatch?: ChartSwatchKind | undefined;
  /** Makes the headers buttons that sort. Default true. */
  sortable?: boolean | undefined;
  /** More rows than this come in pages. Default 100. */
  maxRows?: number | undefined;
  /** Default "md". */
  size?: "sm" | "md" | undefined;
  /** The table's own words, in another language. */
  text?: Partial<ChartTableText> | undefined;
}
export type ChartTableProps<T extends object = object> = ChartTableOwnProps<T> &
  Omit<PartProps<"div">, "children">;

/** The props with the row type erased, which `forwardRef` needs: the exported table is cast back to its generic form. */
type ErasedProps = Omit<ChartTableOwnProps<object>, "index" | "series"> &
  Omit<PartProps<"div">, "children"> & { index: string; series: readonly ChartTableSeries[] };

type Sort = { column: string; down: boolean } | null;

/**
 * The first column stays while the others scroll by, with a hairline where they go under it. The position is written out
 * because styles/build.css leaves Tailwind's word for it out of the prebuilt styles.
 */
const kept =
  "[position:sticky] start-0 z-1 bg-card after:absolute after:inset-y-0 after:end-0 after:w-px after:bg-border after:content-['']";

const Inner = forwardRef<HTMLElement, ErasedProps>(function ChartTable(
  {
    data,
    index,
    series,
    label,
    showLabel = false,
    indexScale = "label",
    format,
    locale,
    timeZone = "UTC",
    indexLabel,
    noValueLabel = "No data",
    total = "none",
    bars = false,
    swatch = "bar",
    sortable = true,
    maxRows = 100,
    size = "md",
    text: ownText,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const resolved = useFormatLocale(locale);
  const [sort, setSort] = useState<Sort>(null);
  const [page, setPage] = useState(0);
  const statusId = useId();
  const text = { ...english, ...ownText } as ChartTableText;

  const times =
    indexScale === "time"
      ? data.map((row) => readTime((row as Record<string, TimeValue | null>)[index], timeZone))
      : null;
  const unit = times && timeUnit(times, timeZone);
  const names = data.map((row, i) => {
    const time = times?.[i] ?? null;
    return time === null || !unit
      ? labelOf(row, index)
      : formatTime(time, unit, resolved, timeZone);
  });
  const columns = series.map((item, s) => {
    const values = data.map((row) => readValue(row, item.key));
    const present = values.filter((value) => value !== null);
    const sum = present.reduce((all, value) => all + value, 0);
    const low = Math.min(0, ...present);
    return {
      ...item,
      values,
      format: valueFormat(resolved, item.format ?? format),
      style: seriesStyle(s, item.color),
      result: present.length === 0 ? null : total === "mean" ? sum / present.length : sum,
      low,
      span: Math.max(0, ...present) - low || 1,
    };
  });

  let order = data.map((_, i) => i);
  if (sort) {
    const values = columns.find(({ key }) => key === sort.column)?.values ?? times;
    const sign = sort.down ? -1 : 1;
    order = order.sort((a, b) => {
      if (!values) {
        return (
          sign *
          (names[a] as string).localeCompare(names[b] as string, undefined, { numeric: true })
        );
      }
      const [first, second] = [values[a] ?? null, values[b] ?? null];
      // A missing value is neither large nor small.
      if (first === null || second === null)
        return Number(first === null) - Number(second === null);
      return sign * (first - second);
    });
  }
  const pages = Math.max(1, Math.ceil(order.length / Math.max(1, maxRows)));
  const current = Math.min(page, pages - 1);
  const shown = order.slice(current * maxRows, (current + 1) * maxRows);
  const cell = size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-2";

  const press = (column: string, downFirst: boolean) => () => {
    setPage(0);
    if (sort?.column !== column) setSort({ column, down: downFirst });
    else setSort(sort.down === downFirst ? { column, down: !downFirst } : null);
  };
  const sortOf = (column: string) =>
    sort?.column === column ? (sort.down ? "descending" : "ascending") : undefined;
  // An empty key can't be a series' name.
  const indexName = indexLabel ?? index;
  const numbers = valueFormat(resolved);

  return usePart(
    "div",
    "chart-table",
    "flex min-w-0 flex-col gap-2",
    {
      ...props,
      children: (
        <>
          <Table className={size === "sm" ? "text-xs" : undefined}>
            <TableCaption className={showLabel ? undefined : "p-0"}>
              <span data-slot="chart-table-label" className={showLabel ? undefined : "sr-only"}>
                {label}
              </span>
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead
                  scope="col"
                  sort={sortOf("")}
                  className={cn(kept, size === "sm" && "h-8 px-2")}
                >
                  {sortable ? (
                    <TableSortButton onClick={press("", false)}>{indexName}</TableSortButton>
                  ) : (
                    indexName
                  )}
                </TableHead>
                {columns.map(({ key, label: name, style }, s) => {
                  const inside = (
                    <>
                      <ChartSwatch swatch={swatch} index={s} color={style.color} />
                      <span data-slot="chart-table-name">{name}</span>
                    </>
                  );
                  return (
                    <TableHead
                      key={key}
                      scope="col"
                      sort={sortOf(key)}
                      className={cn("text-end", size === "sm" && "h-8 px-2")}
                    >
                      {sortable ? (
                        <TableSortButton onClick={press(key, true)}>{inside}</TableSortButton>
                      ) : (
                        <span
                          data-slot="chart-table-head"
                          className="inline-flex items-center gap-1.5"
                        >
                          {inside}
                        </span>
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((row) => (
                <TableRow key={row}>
                  <th
                    scope="row"
                    data-slot="chart-table-row-name"
                    className={cn(
                      kept,
                      cell,
                      "text-start font-normal",
                      times ? "whitespace-nowrap" : "wrap-anywhere min-w-20",
                    )}
                  >
                    {/* Not by dir on the cell: a name in another direction would keep it at the other side. */}
                    <bdi suppressHydrationWarning>{names[row]}</bdi>
                  </th>
                  {columns.map(({ key, values, format: writer, style, low, span }) => {
                    const value = values[row] ?? null;
                    return (
                      <TableCell key={key} className={cn(cell, "relative text-end tabular-nums")}>
                        {bars && value ? (
                          <span
                            data-slot="chart-table-bar"
                            aria-hidden="true"
                            className="absolute inset-y-1 rounded-xs bg-[color-mix(in_oklch,var(--chart-color)_calc(15%_+_13%_*_var(--glow-dark,0)),transparent)] [print-color-adjust:exact] forced-colors:border forced-colors:border-[GrayText]"
                            style={{
                              ...colorOf(style.color),
                              insetInlineStart: `${round(((Math.min(0, value) - low) / span) * 100)}%`,
                              width: `${round((Math.abs(value) / span) * 100)}%`,
                            }}
                          />
                        ) : null}
                        <span
                          data-slot="chart-table-value"
                          className={cn("relative", value === null && "text-muted-foreground")}
                        >
                          {value === null ? (
                            noValueLabel
                          ) : (
                            <bdi suppressHydrationWarning>{writer.format(value)}</bdi>
                          )}
                        </span>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
            {total === "none" ? null : (
              <TableFooter>
                <TableRow>
                  <th
                    scope="row"
                    data-slot="chart-table-total"
                    className={cn(
                      kept,
                      cell,
                      // The row's own tint, but whole: the numbers go by under it.
                      "bg-[color-mix(in_oklch,var(--muted)_50%,var(--card))] text-start",
                    )}
                  >
                    {text[total]}
                  </th>
                  {columns.map(({ key, result, format: writer }) => (
                    <TableCell key={key} className={cn(cell, "text-end tabular-nums")}>
                      {result === null ? (
                        noValueLabel
                      ) : (
                        <bdi suppressHydrationWarning>{writer.format(result)}</bdi>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              </TableFooter>
            )}
          </Table>
          {pages > 1 ? (
            <Pagination
              label={text.pages}
              className="items-center justify-between gap-2 print:hidden"
            >
              <Button
                variant="outline"
                size="sm"
                aria-describedby={statusId}
                // Not disabled, which would drop the focus of somebody who has just come to the first page.
                aria-disabled={current === 0}
                className="aria-disabled:opacity-50"
                onClick={() => setPage(Math.max(0, current - 1))}
              >
                {text.previous}
              </Button>
              <span
                id={statusId}
                data-slot="chart-table-status"
                role="status"
                className="text-center text-muted-foreground text-xs tabular-nums"
                suppressHydrationWarning
              >
                {fillTemplate(text.shown, {
                  from: numbers.format(current * maxRows + 1),
                  to: numbers.format(current * maxRows + shown.length),
                  count: numbers.format(order.length),
                })}
              </span>
              <Button
                variant="outline"
                size="sm"
                aria-describedby={statusId}
                aria-disabled={current === pages - 1}
                className="aria-disabled:opacity-50"
                onClick={() => setPage(Math.min(pages - 1, current + 1))}
              >
                {text.next}
              </Button>
            </Pagination>
          ) : null}
        </>
      ),
    },
    ref,
  );
});

/** The numbers of a chart as a table to read, sort and copy. It takes the chart's own `data`, `index` and `series`. */
export const ChartTable = Inner as unknown as <T extends object>(
  props: ChartTableProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
