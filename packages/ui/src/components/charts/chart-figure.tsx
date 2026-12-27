"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from "react";
import { type ChartHandle, ChartPanelContext, usePanelHandle } from "../../hooks/chart-context.js";
import type { ChartCursor } from "../../hooks/use-chart-cursor.js";
import type { ChartAnimate } from "../../hooks/use-chart-motion.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { goesBack } from "../../lib/goes-back.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** The id of the words that describe the chart, for its slider. */
const DescriptionContext = createContext<string | undefined>(undefined);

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
export const chartHeights = {
  sm: "h-(--glowyx-chart-frame-height,--spacing(40))",
  md: "h-(--glowyx-chart-frame-height,--spacing(64))",
  lg: "h-(--glowyx-chart-frame-height,--spacing(96))",
} as const;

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
  after?: ReactNode | undefined;
  /**
   * What a Chart Panel around the chart gets of it, for a file of its numbers or its sound. A ChartFrame hands itself over
   * already.
   */
  handle?: Omit<ChartHandle, "element"> | undefined;
  children?: ReactNode | undefined;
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
    list.map((cell, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its column
      <td key={i} suppressHydrationWarning>
        {cell}
      </td>
    ));
  return (
    // A table never shrinks below its content, so the box around it does the hiding.
    <div data-slot={`${slot}-table`} className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            {head.map((text, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a header is its column
              <th key={i} scope="col" suppressHydrationWarning>
                {text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, MOST_ROWS).map((row, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, and the caller's labels may repeat
            <tr key={i}>
              <th scope="row" suppressHydrationWarning>
                {row.header}
              </th>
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
    handle,
    children,
    onFocus,
    onBlur,
    onKeyDown,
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

  const emptyRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  usePanelHandle(handle && !empty ? handle : null, () => endRef.current?.closest("figure"));

  // The slider goes with the rows, and the focus with it to the top of the page. It waits in the empty box instead, and
  // goes back when the rows are there again. React says nothing of a focus that it takes away itself, so `on` still
  // knows of it afterwards.
  const on = useRef<HTMLElement | null>(null);
  const cursorSlot = `${slot}-cursor`;
  useBrowserLayoutEffect(() => {
    const figure = on.current;
    if (!figure) return;
    const next = empty
      ? emptyRef.current
      : figure.querySelector<HTMLElement>(`[data-slot="${cursorSlot}"]`);
    if (!next?.contains(next.ownerDocument.activeElement)) next?.focus({ preventScroll: true });
  }, [empty]);

  return usePart(
    "figure",
    slot,
    cn(
      "relative @container flex min-w-0 break-inside-avoid flex-col gap-3 text-(length:--glowyx-chart-axis-text,--theme(--text-xs))/[var(--tw-leading,--theme(--text-xs--line-height))]",
      classes,
    ),
    {
      ...props,
      onFocus: (event: FocusEvent<HTMLElement>) => {
        onFocus?.(event);
        const { target } = event;
        const waits = target === emptyRef.current || target.dataset.slot === cursorSlot;
        on.current = waits ? event.currentTarget : null;
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        onBlur?.(event);
        on.current = null;
      },
      // Last, so that a chart that goes up a level with the key does so first.
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        onKeyDown?.(event);
        if (goesBack(event)) event.preventDefault();
      },
      children: (
        <DescriptionContext.Provider value={words ? wordsId : undefined}>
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
              ref={emptyRef}
              data-slot={`${slot}-empty`}
              tabIndex={-1}
              className={cn(
                "wrap-anywhere relative flex min-h-16 flex-1 items-center justify-center rounded-md text-center text-muted-foreground text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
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
            <p
              data-slot={`${slot}-description`}
              id={wordsId}
              className="sr-only"
              suppressHydrationWarning
            >
              {words}
            </p>
          ) : null}
          {table && !empty && !panel?.hasTable ? (
            <HiddenTable slot={slot} label={label} table={table} moreRows={moreRows} />
          ) : null}
          {empty ? null : after}
          {handle ? <span ref={endRef} data-slot={`${slot}-end`} hidden /> : null}
        </DescriptionContext.Provider>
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

/** The widths of a chart in a round or square plot, which is never as wide as its place. */
const roundWidths = { sm: "max-w-48", md: "max-w-64", lg: "max-w-88" } as const;

export interface ChartFigurePlotProps {
  /** What the data-slots begin with, the same as the ChartFigure's. */
  slot: string;
  /** Names the slider: the chart's own label. */
  label: string;
  /** What `useChartCursor` answers. */
  cursor: Pick<ChartCursor, "plot" | "input">;
  /** The same ref that the cursor has. */
  plotRef: RefObject<HTMLDivElement | null>;
  /** The shape of the plot as CSS has it: "1" for a square, "16 / 9". Without one it fills the figure's height. */
  aspect?: string | undefined;
  /** At most 12, 16 or 22rem wide and in the middle, for a round chart. Default as wide as its place. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The marks, with places in percent of the plot, and a ChartTooltip with an `x` and a `y`. */
  children?: ReactNode | undefined;
}

/**
 * The plot of a chart without axes: a box that is `relative` and `@container`, with the slider of `useChartCursor`, its
 * focus ring, and what a finger needs. It stands inside a ChartFigure. A ChartFrame has a ChartPlot instead.
 */
export function ChartFigurePlot({
  slot,
  label,
  cursor,
  plotRef,
  aspect,
  size,
  children,
}: ChartFigurePlotProps) {
  const descriptionId = useContext(DescriptionContext);
  return (
    <div
      ref={plotRef as RefObject<HTMLDivElement>}
      data-slot={`${slot}-plot`}
      // A finger that slides sideways moves the cursor, and not a drawer around the chart.
      data-base-ui-swipe-ignore="x"
      className={cn(
        "@container relative w-full min-w-0 touch-pan-y touch-pinch-zoom",
        aspect ? "shrink-0" : "min-h-0 flex-1",
        size && cn("mx-auto", roundWidths[size]),
      )}
      style={aspect ? ({ aspectRatio: aspect } as CSSProperties) : undefined}
      {...cursor.plot}
    >
      {/* As large as the plot, so that focus scrolls all of it into view. Unseen: the ring after it stands for it. */}
      <input
        data-slot={`${slot}-cursor`}
        className="peer pointer-events-none absolute inset-0 m-0 size-full opacity-0 outline-none"
        aria-label={label}
        aria-describedby={descriptionId}
        suppressHydrationWarning
        {...cursor.input}
      />
      <span
        data-slot={`${slot}-ring`}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-1 rounded-md peer-focus-visible:outline-hidden peer-focus-visible:ring-(length:--glowyx-ring-width,3px) peer-focus-visible:ring-ring"
      />
      {children}
    </div>
  );
}
