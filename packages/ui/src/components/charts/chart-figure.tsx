"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode, useContext, useId } from "react";
import { ChartPanelContext } from "../../hooks/chart-context.js";
import type { ChartAnimate } from "../../hooks/use-chart-motion.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { fillTemplate } from "../../lib/chart-summary.js";

/** What every chart takes. One that has no use for a prop leaves it out by `Omit`. */
export interface ChartFigureProps {
  /** Accessible name of the chart, and of its keyboard slider and table. */
  label: string;
  /** What the chart shows, read after its name. */
  description?: string | undefined;
  /** Writes `label` and `description` above the chart, for one without a heading of its own. Default false. */
  showLabel?: boolean | undefined;
  /** Without a `description`, says in a sentence what the numbers do, for screen readers. Default true. */
  summary?: boolean | undefined;
  /** 10, 16 or 24rem high, with fewer or more ticks. A height in `className` wins. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** How values are written, such as `{ style: "currency", currency: "USD" }`. */
  format?: Intl.NumberFormatOptions | undefined;
  /** The language of numbers and dates. Default the visitor's; on the server and in the first paint US English. */
  locale?: Intl.LocalesArgument | undefined;
  /** Header of the table's first column. Default the index field's name. */
  indexLabel?: string | undefined;
  /** Stands for a missing value. Default "No data". */
  noValueLabel?: string | undefined;
  /** Stands in the chart's place while it has no values. Default "No data". */
  emptyLabel?: string | undefined;
  /** Whether the data is on its way: without any yet, a quiet placeholder stands in the chart's place. Default false. */
  loading?: boolean | undefined;
  /** What a screen reader says for the placeholder. Default "Loading". */
  loadingLabel?: string | undefined;
  /** Whether values glide to new ones, the chart also draws itself in once, or nothing moves. Default "change". */
  animate?: ChartAnimate | undefined;
}

/** A chart's numbers as the table for screen readers has them. */
export interface ChartTableView {
  head: readonly string[];
  rows: readonly { header: string; cells: readonly string[] }[];
  foot?: { header: string; cells: readonly string[] } | undefined;
}

/** Most rows of the hidden table: a page with ten thousand cells that nobody sees is a slow one. */
const MOST_ROWS = 500;

/** The heights of the charts that fill their place. */
export const chartHeights = { sm: "h-40", md: "h-64", lg: "h-96" } as const;

export interface ChartFigurePartProps
  extends Pick<
      ChartFigureProps,
      "label" | "description" | "showLabel" | "summary" | "emptyLabel" | "loading" | "loadingLabel"
    >,
    Omit<PartProps<"figure">, "slot"> {
  /** What the data-slots begin with: "pie-chart". */
  slot: string;
  /** Classes of the chart itself, before the caller's `className`: its height or its width. */
  classes?: string | undefined;
  /** Whether there is nothing to draw. */
  empty: boolean;
  /** What the numbers do, in words. */
  summaryText?: string | undefined;
  /** Left out by a chart that shows a table or a list of the same words. */
  table?: ChartTableView | undefined;
  /** What the table's last row says when it was cut, with a place for {count}. */
  moreRows?: string | undefined;
  /** The id for the description, where the chart's slider names it too. */
  descriptionId?: string | undefined;
  /** What a screen reader reads after the table, such as a list of targets. */
  after?: ReactNode;
  children?: ReactNode;
}

function HiddenTable({
  slot,
  label,
  table: { head, rows, foot },
  moreRows,
}: {
  slot: string;
  label: string;
  table: ChartTableView;
  moreRows: string;
}) {
  const cells = (list: readonly string[]) =>
    // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its column
    list.map((cell, i) => <td key={i}>{cell}</td>);
  return (
    // A table never shrinks below its content, so the box around it does the hiding.
    <div data-slot={`${slot}-table`} className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            {head.map((text, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a header is its column
              <th key={i} scope="col">
                {text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, MOST_ROWS).map((row, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, and the caller's labels may repeat
            <tr key={i}>
              <th scope="row">{row.header}</th>
              {cells(row.cells)}
            </tr>
          ))}
          {rows.length > MOST_ROWS ? (
            <tr>
              <td colSpan={head.length}>
                {fillTemplate(moreRows, { count: rows.length - MOST_ROWS })}
              </td>
            </tr>
          ) : null}
        </tbody>
        {foot ? (
          <tfoot>
            <tr>
              <th scope="row">{foot.header}</th>
              {cells(foot.cells)}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}

/**
 * What surrounds the drawing of every chart: a figure with a name, a description or a summary in words, the text for no
 * data, the placeholder while it loads, and the table for screen readers. It knows nothing of axes, so a pie doesn't
 * load them.
 */
export const ChartFigure = forwardRef<HTMLElement, ChartFigurePartProps>(function ChartFigure(
  {
    slot,
    label,
    description,
    showLabel = false,
    summary = true,
    summaryText,
    emptyLabel = "No data",
    loading = false,
    loadingLabel = "Loading",
    classes,
    empty,
    table,
    moreRows = "{count} more rows",
    descriptionId,
    after,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const id = useId();
  const panel = useContext(ChartPanelContext);
  const wordsId = descriptionId ?? `${id}-description`;
  const words = description ?? (summary && !empty ? summaryText : undefined);
  const captionId = `${id}-label`;
  const namedBy = panel?.titleId ?? (showLabel ? captionId : undefined);
  const hiddenWords = words && !(showLabel && description);

  return usePart(
    "figure",
    slot,
    cn("relative @container flex min-w-0 break-inside-avoid flex-col gap-3 text-xs", classes),
    {
      ...props,
      children: (
        <>
          {showLabel ? (
            <figcaption data-slot={`${slot}-caption`} className="flex min-w-0 flex-col gap-0.5">
              <span
                data-slot={`${slot}-label`}
                id={captionId}
                className="wrap-break-word font-medium text-sm"
              >
                {label}
              </span>
              {description ? (
                <span
                  data-slot={`${slot}-description`}
                  id={wordsId}
                  className="wrap-break-word text-muted-foreground"
                >
                  {description}
                </span>
              ) : null}
            </figcaption>
          ) : null}
          {empty ? (
            <div
              data-slot={`${slot}-empty`}
              className={cn(
                "wrap-anywhere relative flex min-h-16 flex-1 items-center justify-center rounded-md text-center text-muted-foreground text-sm",
                loading && "animate-pulse bg-muted motion-reduce:animate-none forced-colors:border",
              )}
            >
              {loading ? (
                <span data-slot={`${slot}-loading`} className="sr-only">
                  {loadingLabel}
                </span>
              ) : (
                emptyLabel
              )}
            </div>
          ) : (
            children
          )}
          {hiddenWords ? (
            <p data-slot={`${slot}-description`} id={wordsId} className="sr-only">
              {words}
            </p>
          ) : null}
          {table && !empty && !panel?.hasTable ? (
            <HiddenTable slot={slot} label={label} table={table} moreRows={moreRows} />
          ) : null}
          {empty ? null : after}
        </>
      ),
    },
    ref,
    {
      ...(namedBy ? { "aria-labelledby": namedBy } : { "aria-label": label }),
      ...(words ? { "aria-describedby": wordsId } : {}),
      ...(loading ? { "aria-busy": true } : {}),
      "data-loading": loading ? "" : undefined,
    },
  );
});
