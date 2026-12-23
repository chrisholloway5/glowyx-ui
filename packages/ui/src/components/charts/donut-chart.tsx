"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefAttributes,
  useId,
  useMemo,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type ChartSeries,
  chartColors,
  type NumericKey,
  readValue,
  ringDashes,
  round,
  shares,
  valueFormat,
} from "../../lib/chart-utils.js";
import { useChartLocale } from "./chart-parts.js";

export interface DonutChartOwnProps<T extends object> {
  /** One row per segment, drawn clockwise from the top in the order given. The chart never sorts. */
  data: readonly T[];
  /** The field that names each segment: shown as written in the legend and the centre. */
  index: keyof T & string;
  /** The number field, and its column header in the legend. */
  series: Omit<ChartSeries<NumericKey<T>>, "color">;
  /** Accessible name of the chart, and of its legend table. */
  label: string;
  /** What the chart shows, read after its name. */
  description?: string | undefined;
  /** A colour for each row of `data`, in order. A shorter list goes to the segments as drawn and starts again past its end, as the default five chart colours do. */
  colors?: readonly string[] | undefined;
  /** How many segments to draw before the rest, the smallest, merge into Other. A single one left keeps its name. Default 5. */
  maxSegments?: number | undefined;
  otherLabel?: string | undefined;
  totalLabel?: string | undefined;
  shareLabel?: string | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  locale?: Intl.LocalesArgument | undefined;
  indexLabel?: string | undefined;
  noValueLabel?: string | undefined;
  emptyLabel?: string | undefined;
}

export type DonutChartProps<T extends object> = DonutChartOwnProps<T> &
  Omit<PartProps<"figure">, "children">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<DonutChartOwnProps<object>, "data" | "index" | "series"> &
  Omit<PartProps<"figure">, "children"> & {
    data: readonly object[];
    index: string;
    series: Omit<ChartSeries, "color">;
  };

const RADIUS = 41;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** The space after each segment. */
const GAP = 1;
/**
 * The least of the ring that a value takes: its gap, and as much again to be seen. A shorter arc would
 * draw next to nothing. The larger segments make the room, unless hundreds are all as small.
 */
const LEAST_SHARE = (2 * GAP) / CIRCUMFERENCE;
/** The merged row's id: no row of the data has it. */
const OTHER = -1;

interface DonutRow {
  /** The row's place in the data, which labels can't be: two rows may share one. */
  id: number;
  label: string;
  value: number | null;
}

const isDrawn = (row: DonutRow): row is DonutRow & { value: number } =>
  row.value !== null && row.value > 0;

/**
 * The rows as listed: past `max` positive ones, the largest `max` stay where they are and the rest become one last
 * row. A single row left over goes last under its own name, which "Other" would hide.
 */
function mergeRows(
  rows: readonly DonutRow[],
  max: number,
  otherLabel: string,
): readonly DonutRow[] {
  const drawn = rows.filter(isDrawn);
  if (drawn.length <= max) return rows;
  // Sorting is stable, so the earlier of two equal rows stays.
  const rest = drawn.sort((a, b) => b.value - a.value).slice(Math.max(0, max));
  const merged = new Set(rest.map((row) => row.id));
  const last =
    rest.length === 1
      ? rest
      : [{ id: OTHER, label: otherLabel, value: rest.reduce((sum, row) => sum + row.value, 0) }];
  return [...rows.filter((row) => !merged.has(row.id)), ...last];
}

/**
 * Each drawn row's colour. With a colour for every row of the data, a row keeps its own whichever
 * others are drawn. A shorter list goes to the segments as drawn, up to `max` of them, and starts
 * again past its end. Where that would give the last segment the first one's colour, which it
 * touches, it takes the next.
 */
function ringColors(
  drawn: readonly DonutRow[],
  rowCount: number,
  colors: readonly string[],
  max: number,
): string[] {
  return drawn.map(({ id }, i) => {
    if (id !== OTHER && colors.length >= rowCount) return colors[id] as string;
    if (id === OTHER || i >= max) return "var(--muted-foreground)";
    const meetsFirst = i > 0 && i === drawn.length - 1 && i % colors.length === 0;
    return colors[(meetsFirst ? i + 1 : i) % colors.length] as string;
  });
}

const colorOf = (color: string) => ({ "--chart-color": color }) as CSSProperties;

/**
 * A name in the legend. A table column never gets narrower than its longest word, so below the
 * ring a word may break anywhere to fit. Beside it, that would squeeze every name before the ring
 * gave way, so there only a word wider than the column's cap breaks. The cap is the chart's width
 * less 19rem (the ring, the gap, and 6rem for the swatch and numbers), and never under 6rem.
 */
const nameClasses = "min-w-0 wrap-anywhere @sm:max-w-[max(6rem,100cqi-19rem)] @sm:wrap-break-word";

const Chart = forwardRef<HTMLElement, ErasedProps>(function DonutChart(
  {
    data,
    index,
    series,
    label,
    description,
    colors,
    maxSegments = 5,
    otherLabel = "Other",
    totalLabel = "Total",
    shareLabel = "Share",
    format,
    locale,
    indexLabel,
    noValueLabel = "No data",
    emptyLabel = "No data",
    ...props
  },
  ref,
) {
  const descriptionId = useId();
  const resolved = useChartLocale(locale);
  const formatValue = useMemo(() => valueFormat(resolved, format), [resolved, format]);
  const formatShare = useMemo(() => valueFormat(resolved, { style: "percent" }), [resolved]);
  const [hovered, setHovered] = useState<number | null>(null);

  const rows = mergeRows(
    data.map((row, id) => ({
      id,
      label: String((row as Record<string, unknown>)[index]),
      value: readValue(row, series.key),
    })),
    maxSegments,
    otherLabel,
  );
  const drawn = rows.filter(isDrawn);
  const values = drawn.map((row) => row.value);
  const sum = values.reduce((total, value) => total + value, 0);
  const percents = shares(values);
  const palette = ringColors(
    drawn,
    data.length,
    colors?.length ? colors : chartColors,
    maxSegments,
  );
  const drawnShares = values.map((value) => Math.max(value / sum, LEAST_SHARE));
  const segments = ringDashes(drawnShares, CIRCUMFERENCE, GAP).map((dash, i) => {
    const { id, label } = drawn[i] as DonutRow;
    const color = palette[i] as string;
    return { ...dash, id, label, color, share: formatShare.format((percents[i] as number) / 100) };
  });
  const segmentOf = new Map(segments.map((segment) => [segment.id, segment]));

  const active = hovered === null ? undefined : segmentOf.get(hovered);
  // A row that leaves the ring while hovered fires no pointerleave, and would light up again on its return.
  if (hovered !== null && !active) setHovered(null);
  const hover = (id: number) => ({
    onPointerEnter: () => setHovered(id),
    onPointerLeave: () => setHovered(null),
  });

  const hasData = rows.some((row) => row.value !== null);
  const total = formatValue.format(sum);
  const headline = active ? active.share : total;

  return usePart(
    "figure",
    "donut-chart",
    "relative @container min-w-0",
    {
      ...props,
      children: hasData ? (
        <>
          <div
            data-slot="donut-chart-body"
            className="flex flex-col items-center gap-4 @sm:flex-row"
          >
            <div data-slot="donut-chart-ring" className="relative w-full max-w-48">
              <svg
                data-slot="donut-chart-svg"
                aria-hidden="true"
                viewBox="0 0 100 100"
                className="-rotate-90 block aspect-square w-full"
              >
                {segments.map(({ id, color, length, offset }) => (
                  <circle
                    key={id}
                    data-slot="donut-chart-segment"
                    data-dimmed={active && active.id !== id ? "" : undefined}
                    cx={50}
                    cy={50}
                    r={RADIUS}
                    strokeWidth={18}
                    className="fill-none stroke-(--chart-color) transition-[stroke-dasharray,stroke-dashoffset,opacity] duration-150 data-dimmed:opacity-35 motion-reduce:transition-none forced-colors:stroke-[CanvasText]"
                    style={{
                      ...colorOf(color),
                      strokeDasharray: `${round(length)} ${round(CIRCUMFERENCE - length)}`,
                      strokeDashoffset: -round(offset),
                    }}
                    {...hover(id)}
                  />
                ))}
              </svg>
              <div
                data-slot="donut-chart-center"
                aria-hidden="true"
                className="@container pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
              >
                {/* The hole is 64% of the ring: a total longer than seven characters shrinks to stay inside it. */}
                <bdi
                  data-slot="donut-chart-center-value"
                  className="whitespace-nowrap font-semibold text-2xl tabular-nums"
                  style={{
                    fontSize: `min(var(--text-2xl, 1.5rem), ${round(88 / headline.length)}cqi)`,
                  }}
                >
                  {headline}
                </bdi>
                {/* The legend shows a segment's name whole, so it may be cut here. Nothing else shows the total's label, so a long one shrinks instead: it wraps, so by the root of its length. */}
                <span
                  data-slot="donut-chart-center-label"
                  className={cn(
                    "max-w-1/2 wrap-break-word text-muted-foreground text-xs",
                    active && "line-clamp-2",
                  )}
                  style={
                    active
                      ? undefined
                      : {
                          fontSize: `min(var(--text-xs, 0.75rem), ${round(36 / Math.sqrt(totalLabel.length))}cqi)`,
                        }
                  }
                >
                  {active ? active.label : totalLabel}
                </span>
              </div>
            </div>
            <table data-slot="donut-chart-legend" className="border-collapse text-xs">
              <caption data-slot="donut-chart-caption" className="sr-only">
                {label}
              </caption>
              <thead>
                <tr>
                  <th scope="col" data-slot="donut-chart-head" className="p-0">
                    <span data-slot="donut-chart-head-text" className="sr-only">
                      {indexLabel ?? index}
                    </span>
                  </th>
                  <th scope="col" data-slot="donut-chart-head" className="p-0">
                    <span data-slot="donut-chart-head-text" className="sr-only">
                      {series.label}
                    </span>
                  </th>
                  <th scope="col" data-slot="donut-chart-head" className="p-0">
                    <span data-slot="donut-chart-head-text" className="sr-only">
                      {shareLabel}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const segment = segmentOf.get(row.id);
                  return (
                    <tr
                      key={row.id}
                      data-slot="donut-chart-row"
                      {...(segment ? hover(row.id) : undefined)}
                    >
                      <th
                        scope="row"
                        data-slot="donut-chart-row-header"
                        className="py-1 ps-0 pe-3 text-start font-normal text-muted-foreground"
                      >
                        <span data-slot="donut-chart-name" className="flex items-center gap-1.5">
                          <span
                            data-slot="donut-chart-swatch"
                            aria-hidden="true"
                            className={cn(
                              "size-2.5 shrink-0 rounded-[calc(var(--radius)/4)] bg-(--chart-color) [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
                              !segment && "invisible",
                            )}
                            style={segment ? colorOf(segment.color) : undefined}
                          />
                          <span data-slot="donut-chart-label" className={nameClasses}>
                            {row.label}
                          </span>
                        </span>
                      </th>
                      <td
                        data-slot="donut-chart-value"
                        className="py-1 ps-0 pe-3 text-end tabular-nums"
                      >
                        {row.value === null ? (
                          // Below the ring, the names take the room that a long text would squeeze them out of.
                          <span
                            data-slot="donut-chart-value-text"
                            className="inline-block max-w-22 wrap-break-word @sm:max-w-none"
                          >
                            {noValueLabel}
                          </span>
                        ) : (
                          // A right-to-left page would move the sign to the number's other end.
                          <bdi data-slot="donut-chart-value-text" className="whitespace-nowrap">
                            {formatValue.format(row.value)}
                          </bdi>
                        )}
                      </td>
                      <td
                        data-slot="donut-chart-share"
                        className="py-1 ps-0 pe-0 text-end text-muted-foreground tabular-nums"
                      >
                        {segment ? <bdi>{segment.share}</bdi> : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" data-slot="donut-chart-foot" className="p-0">
                    <span data-slot="donut-chart-foot-text" className="sr-only">
                      {totalLabel}
                    </span>
                  </th>
                  <td data-slot="donut-chart-foot" className="p-0">
                    <span data-slot="donut-chart-foot-text" className="sr-only">
                      {total}
                    </span>
                  </td>
                  <td data-slot="donut-chart-foot" className="p-0" />
                </tr>
              </tfoot>
            </table>
          </div>
          {description ? (
            <p data-slot="donut-chart-description" id={descriptionId} className="sr-only">
              {description}
            </p>
          ) : null}
        </>
      ) : (
        <div
          data-slot="donut-chart-body"
          className="wrap-anywhere flex min-h-48 items-center justify-center text-center text-muted-foreground text-sm"
        >
          {emptyLabel}
        </div>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "aria-label": label,
      ...(description && hasData ? { "aria-describedby": descriptionId } : {}),
    },
  );
});

/** Parts of a whole as a ring, with a legend that lists each value and its share. */
export const DonutChart = Chart as unknown as <T extends object>(
  props: DonutChartProps<T> & RefAttributes<HTMLElement>,
) => ReactNode;
