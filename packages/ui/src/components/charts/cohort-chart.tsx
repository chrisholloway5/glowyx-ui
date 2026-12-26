"use client";

import { cn } from "cn";
import { type CSSProperties, type ForwardedRef, forwardRef } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { type ColorScaleOptions, colorSteps, noValueFill } from "../../lib/chart-color-scale.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { exactFormat, round } from "../../lib/chart-utils.js";
import {
  type CohortCell,
  type CohortOptions,
  type CohortRow,
  lastNumber,
  readCohorts,
} from "../../lib/cohort-chart-math.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartScaleLegend } from "./chart-scale-legend.js";

export interface CohortChartOwnProps extends Omit<ChartFigureProps, "animate">, CohortOptions {
  /** One row for each cohort, the oldest or the newest first. */
  data: readonly CohortRow[];
  /** What a period is. Default "Month". */
  periodLabel?: string | undefined;
  /** A first row with the average, for which each cohort weighs as much as it is large. Default true. */
  average?: boolean | undefined;
  /** Default "Average". */
  averageLabel?: string | undefined;
  /** A column with the size of each cohort. Default true. */
  showSizes?: boolean | undefined;
  /** Default "Size". */
  sizeLabel?: string | undefined;
  /** How the shares are written. Default whole percentages. `format` is for the counts. */
  percentFormat?: Intl.NumberFormatOptions | undefined;
  /** How sizes are written, where the counts are money. Default `format`. */
  sizeFormat?: Intl.NumberFormatOptions | undefined;
  /** How values turn into steps of colour. Default five equal steps, from 0 to 100% for shares. */
  scale?: ColorScaleOptions | undefined;
  /** Explains the colours below the table. Default true. */
  legend?: boolean | undefined;
  /** Says what the dashed cells of `partialLast` are. Default "Not finished yet". */
  partialLabel?: string | undefined;
  /** The summary for screen readers. Default "The average of {period} {number} is {value}." */
  averageText?: string | undefined;
  /** The picked cohort, by its `id` or its `label`, when you hold it. */
  value?: string | null | undefined;
  /** The cohort that is picked to begin with. */
  defaultValue?: string | null | undefined;
  /** Called with the picked cohort, and with null when it is pressed again. With it the names are buttons. */
  onValueChange?: ((value: string | null) => void) | undefined;
}

export type CohortChartProps = CohortChartOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "cohort-chart";

const heights = {
  sm: "min-h-(--glowyx-cohort-chart-height,--spacing(7))",
  md: "min-h-(--glowyx-cohort-chart-height,--spacing(9))",
  lg: "min-h-(--glowyx-cohort-chart-height,--spacing(12))",
} as const;
const texts = { sm: "text-xs", md: "text-xs", lg: "text-sm" } as const;
const blanks = { sm: "min-h-40", md: "min-h-64", lg: "min-h-96" } as const;
/** The most a period's column grows to, in rem. */
const widths = { sm: 4, md: 5, lg: 6.5 } as const;

const face =
  "relative flex h-full items-center justify-center whitespace-nowrap rounded-(--glowyx-cohort-chart-radius,calc(var(--radius)*0.3)) px-1.5 tabular-nums";
const dashed = "border border-muted-foreground border-dashed";

/** How many of each group of newcomers are still there, period after period, as a table of shades. */
export const CohortChart = forwardRef<HTMLElement, CohortChartProps>(function CohortChart(
  {
    data,
    show = "percent",
    partialLast = false,
    periodLabel = "Month",
    average = true,
    averageLabel = "Average",
    showSizes = true,
    sizeLabel = "Size",
    percentFormat,
    sizeFormat,
    scale,
    legend = true,
    partialLabel = "Not finished yet",
    averageText = "The average of {period} {number} is {value}.",
    value,
    defaultValue,
    onValueChange,
    size = "md",
    format,
    locale: givenLocale,
    indexLabel = "Cohort",
    noValueLabel = "No data",
    className,
    style,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const { cells, average: means } = readCohorts(data, { show, partialLast });
  const values = cells.map((row) => row.map((cell) => cell.value));
  const counts = data.map((row) => (Number.isFinite(row.size) ? row.size : null));
  const shares = show === "percent";
  const people = exactFormat(counts, locale, sizeFormat ?? format);
  const number = shares
    ? new Intl.NumberFormat(locale, { style: "percent", ...percentFormat })
    : exactFormat(values.flat(), locale, format);
  const plain = new Intl.NumberFormat(locale);
  const steps = colorSteps(values.flat(), shares ? { domain: [0, 1], ...scale } : scale);
  const edge = shares ? number : exactFormat(steps.edges.filter(Number.isFinite), locale, format);

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  // A value alone shows which one is picked, and leaves picking to something else on the page.
  const canPick =
    onValueChange !== undefined || (value === undefined && defaultValue !== undefined);

  // The widths are worked out from the texts, so that the server's table is the finished one.
  const longest = Math.max(
    2,
    ...values.flatMap((row) => row.map((n) => (n === null ? 0 : number.format(n).length))),
  );
  const least = round(longest * 0.5 * (size === "lg" ? 1.17 : 1) + 0.8);
  const names = data.map(({ label }) => label);
  const ids = data.map(({ id, label }) => id ?? label);
  const nameWidth = round(
    Math.min(10, Math.max(...[indexLabel, ...names].map(({ length }) => length)) * 0.5 + 1),
  );
  const missing = cells.some((row) => row.some(({ kind }) => kind === "missing"));
  const last = lastNumber(means);

  const cell = (
    { value: n, kind, running }: CohortCell,
    period: number,
    row?: "average" | undefined,
  ) => {
    const step = steps.stepOf(n);
    return (
      <TableCell
        key={period}
        className={cn("relative h-px p-px", row && "border-border border-b pb-2")}
      >
        {kind === "future" ? null : (
          <span
            data-slot={`${slot}-cell`}
            data-kind={running ? "running" : kind}
            className={cn(
              face,
              heights[size],
              step !== null &&
                !running &&
                "[print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
              running && dashed,
              kind === "missing" && [noValueFill, "[print-color-adjust:exact]"],
              kind === "none" && "text-muted-foreground",
            )}
            style={
              step === null || running
                ? undefined
                : { background: steps.colors[step], color: steps.onColors[step] }
            }
          >
            {n === null ? null : (
              <bdi data-slot={`${slot}-value`} suppressHydrationWarning>
                {number.format(n)}
              </bdi>
            )}
            {kind === "none" ? <span aria-hidden="true">–</span> : null}
            {n === null || running ? (
              <span data-slot={`${slot}-note`} className="sr-only">
                {n === null ? noValueLabel : `, ${partialLabel}`}
              </span>
            ) : null}
          </span>
        )}
      </TableCell>
    );
  };
  const nameOf = (text: string) => (
    // A width of its own: a column that stays in view may not take the room of those that scroll.
    <span
      data-slot={`${slot}-name`}
      className="wrap-anywhere block whitespace-normal"
      style={{ width: `min(${nameWidth}rem, 28cqi)` }}
    >
      <bdi>{text}</bdi>
    </span>
  );
  const side = "py-px ps-1 pe-2";
  const sizeCell = (text: string, row?: "average" | undefined) =>
    showSizes ? (
      <TableCell
        pin="start"
        numeric
        className={cn(side, "w-px text-muted-foreground", row && "border-border border-b pb-2")}
      >
        <bdi suppressHydrationWarning>{text}</bdi>
      </TableCell>
    ) : null;

  const known = counts.filter((n) => n !== null);
  const sizes = known.reduce((sum, n) => sum + n, 0) / (known.length || 1);
  // Nobody is a fifth of a person.
  const mean = known.every(Number.isInteger) ? Math.round(sizes) : sizes;

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes="w-full max-w-(--glowyx-cohort-chart-width)"
      className={cn(last < 0 && blanks[size], className)}
      style={
        {
          "--glowyx-cohort-chart-width": `${round(
            (means.length || 6) * Math.max(least, widths[size]) + nameWidth + 6,
          )}rem`,
          ...style,
        } as CSSProperties
      }
      empty={values.every((row) => row.every((n) => n === null))}
      summaryText={
        last < 0
          ? undefined
          : fillTemplate(averageText, {
              period: periodLabel,
              number: plain.format(last),
              value: number.format(means[last] as number),
            })
      }
      handle={{
        label: props.label,
        rows: names,
        visible: names.map((_, row) => row),
        values: means.map((_, period) => values.map((row) => row[period] ?? null)),
        series: means.map((_, period) => ({
          ...seriesStyle(period),
          key: String(period),
          label: `${periodLabel} ${plain.format(period)}`,
          index: period,
          hidden: false,
          dimmed: false,
          muted: false,
          axis: "start",
          swatch: "cell",
        })),
        show: () => {},
        hide: () => {},
      }}
    >
      <Table
        aria-label={props.label}
        size="sm"
        lines="none"
        className={texts[size]}
        // Room for the edge of the columns that stay, or the box would scroll by that pixel. Its corners are as round as
        // a cell's, or they would cut one off.
        containerClassName="rounded-[calc(var(--glowyx-cohort-chart-radius,calc(var(--radius)*0.3))+1px)] pb-px"
      >
        <TableHeader>
          <TableRow>
            <TableHead
              scope="col"
              rowSpan={2}
              pin="start"
              className={cn(side, "w-px align-bottom")}
            >
              {nameOf(indexLabel)}
            </TableHead>
            {showSizes ? (
              <TableHead
                scope="col"
                rowSpan={2}
                pin="start"
                numeric
                className={cn(side, "w-px align-bottom")}
              >
                {sizeLabel}
              </TableHead>
            ) : null}
            <TableHead
              scope="colgroup"
              colSpan={means.length}
              className="h-auto px-1 pb-0.5 text-start"
            >
              {periodLabel}
            </TableHead>
          </TableRow>
          <TableRow>
            {means.map((_, period) => (
              <TableHead
                // biome-ignore lint/suspicious/noArrayIndexKey: a period is its number
                key={period}
                scope="col"
                className="h-auto px-px pb-1 text-center font-normal tabular-nums"
              >
                <span
                  data-slot={`${slot}-period`}
                  className="block"
                  style={{ minWidth: `${least}rem` }}
                  suppressHydrationWarning
                >
                  {plain.format(period)}
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        {average ? (
          <TableBody>
            <TableRow data-slot={`${slot}-average`}>
              <TableHead
                scope="row"
                pin="start"
                className={cn(side, "border-border border-b pb-2 text-foreground")}
              >
                {nameOf(averageLabel)}
              </TableHead>
              {sizeCell(people.format(mean), "average")}
              {means.map((n, period) =>
                cell(
                  { value: n, kind: n === null ? "future" : "value", running: false },
                  period,
                  "average",
                ),
              )}
            </TableRow>
          </TableBody>
        ) : null}
        <TableBody className={average ? "[&>tr:first-child>:where(td,th)]:pt-2" : undefined}>
          {data.map((cohort, row) => {
            const id = ids[row] as string;
            const isPicked = picked === id;
            return (
              <TableRow
                key={ids.indexOf(id) === row ? id : `${id} ${row}`}
                data-selected={isPicked}
              >
                <TableHead
                  scope="row"
                  pin="start"
                  aria-current={isPicked && !canPick ? true : undefined}
                  className={cn(side, "font-normal text-foreground")}
                >
                  {canPick ? (
                    <button
                      type="button"
                      data-slot={`${slot}-pick`}
                      aria-pressed={isPicked}
                      onClick={() => setPicked(isPicked ? null : id)}
                      className="-mx-1 flex min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) items-center rounded-sm px-1 text-start underline decoration-muted-foreground/50 decoration-dotted underline-offset-4 hover:decoration-solid focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset aria-pressed:font-medium aria-pressed:decoration-solid"
                    >
                      {nameOf(cohort.label)}
                    </button>
                  ) : (
                    nameOf(cohort.label)
                  )}
                </TableHead>
                {sizeCell(counts[row] === null ? noValueLabel : people.format(cohort.size))}
                {(cells[row] ?? []).map((one, period) => cell(one, period))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {legend ? (
        <ChartScaleLegend
          slot={`${slot}-legend`}
          scale={steps}
          format={edge.format}
          noValue={missing}
          noValueLabel={noValueLabel}
        />
      ) : null}
      {legend && cells.some((row) => row.some(({ running }) => running)) ? (
        <p
          data-slot={`${slot}-running`}
          className="flex min-w-0 items-center gap-1.5 text-muted-foreground"
        >
          <span
            aria-hidden="true"
            data-slot={`${slot}-swatch`}
            className={cn("h-2.5 w-4 shrink-0 rounded-[calc(var(--radius)/4)]", dashed)}
          />
          {partialLabel}
        </p>
      ) : null}
    </ChartFigure>
  );
});
