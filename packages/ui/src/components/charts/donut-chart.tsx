"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { arcPath, shareAngles } from "../../lib/arc-path.js";
import {
  isPart,
  mergeShares,
  OTHER_SHARE,
  type ShareRow,
  shareColors,
} from "../../lib/chart-shares.js";
import {
  type ChartSeries,
  chartColors,
  colorOf,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  ringDashes,
  round,
  shares,
  valueFormat,
} from "../../lib/chart-utils.js";
import { PatternDefs, patternMark } from "./chart-patterns.js";
import { ChartShareTable } from "./chart-share-table.js";

export interface DonutChartOwnProps<T extends object> {
  /** One row per segment, drawn clockwise from the top in the order given. The chart never sorts. */
  data: readonly T[];
  /** The text or number field that names each segment: shown as written in the legend and the centre. */
  index: LabelKey<T>;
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
  /** A whole ring, or the upper half of one, which is half as high. Default "full". */
  shape?: "full" | "half" | undefined;
  /** How wide the ring's band is: 8, 18 or 28% of its width. Default "md". */
  thickness?: "thin" | "md" | "thick" | undefined;
  /** The most the ring grows to: 8, 12 or 16rem. The legend takes the rest. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** Square ends, or round ones that stay inside the segment. Default "square". */
  corner?: "square" | "round" | undefined;
  /** Tells segments apart by pattern as well as by colour. Default false. */
  patterns?: boolean | undefined;
  /** Beside the ring, always below it, or for screen readers alone. Default "end", which goes below in a narrow place. */
  legend?: "end" | "bottom" | "none" | undefined;
  /** What stands in the middle while no segment is pointed at or picked: the total, the largest, or never anything. Default "total". */
  center?: "total" | "largest" | "none" | undefined;
  /** Your own content for the middle, in place of `center`. */
  children?: ReactNode | undefined;
  /** The picked segment, by its text in the index field or by `idKey`, when you hold it. */
  value?: string | null | undefined;
  /** The segment that is picked to begin with. */
  defaultValue?: string | null | undefined;
  /** The segment that was picked, and null when it is pressed again. With it the legend's names are buttons, so with `legend="none"` nothing can be picked. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The field that holds a row's id, where two rows may have the same name. Default the index field. */
  idKey?: LabelKey<T> | undefined;
}

export type DonutChartProps<T extends object> = DonutChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<DonutChartOwnProps<object>, "data" | "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    data: readonly object[];
    index: string;
    idKey?: string | undefined;
    series: Omit<ChartSeries, "color">;
  };

/** The width of the band in a ring 100 wide. */
const strokes = { thin: 8, md: 18, thick: 28 } as const;
/** The radius of the hole that the texts in the middle were measured in. */
const HOLE = 32;
/** The space after each segment. */
const GAP = 1;
/** The most that a corner is rounded by: a thick band with half circles for ends would be hard to compare. */
const CORNER = 6;

/** The ring's greatest width, and the least room for the text when there is no data. */
const sizes = {
  sm: {
    ring: "max-w-(--glowyx-donut-chart-width,--spacing(32))",
    alone: "w-(--glowyx-donut-chart-width,--spacing(32))",
    empty: {
      full: "min-h-(--glowyx-donut-chart-width,--spacing(32))",
      half: "min-h-[calc(var(--glowyx-donut-chart-width,--spacing(32))/2)]",
    },
    px: 128,
  },
  md: {
    ring: "max-w-(--glowyx-donut-chart-width,--spacing(48))",
    alone: "w-(--glowyx-donut-chart-width,--spacing(48))",
    empty: {
      full: "min-h-(--glowyx-donut-chart-width,--spacing(48))",
      half: "min-h-[calc(var(--glowyx-donut-chart-width,--spacing(48))/2)]",
    },
    px: 192,
  },
  lg: {
    ring: "max-w-(--glowyx-donut-chart-width,--spacing(64))",
    alone: "w-(--glowyx-donut-chart-width,--spacing(64))",
    empty: {
      full: "min-h-(--glowyx-donut-chart-width,--spacing(64))",
      half: "min-h-[calc(var(--glowyx-donut-chart-width,--spacing(64))/2)]",
    },
    px: 256,
  },
} as const;

/** The name in the middle, inside the hole. */
const labelWidths = { thin: "max-w-[62%]", md: "max-w-1/2", thick: "max-w-[36%]" } as const;

const segmentClasses =
  "transition-opacity duration-150 data-dimmed:opacity-35 motion-reduce:transition-none";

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
    shape = "full",
    thickness = "md",
    size = "md",
    corner = "square",
    patterns = false,
    legend = "end",
    center = "total",
    children,
    value: given,
    defaultValue,
    onValueChange,
    idKey,
    ...props
  },
  ref,
) {
  const descriptionId = useId();
  const resolved = useFormatLocale(locale);
  const formatValue = useMemo(() => valueFormat(resolved, format), [resolved, format]);
  const formatShare = useMemo(() => valueFormat(resolved, { style: "percent" }), [resolved]);
  const [hovered, setHovered] = useState<number | null>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const patternId = useId();

  const rows = mergeShares(
    data.map((row, id) => ({
      id,
      key: labelOf(row, idKey ?? index),
      label: labelOf(row, index),
      value: readValue(row, series.key),
    })),
    maxSegments,
    otherLabel,
  );
  const drawn = rows.filter(isPart);
  const values = drawn.map((row) => row.value);
  const sum = values.reduce((total, value) => total + value, 0);
  const percents = shares(values);
  const palette = shareColors(
    drawn,
    data.length,
    colors?.length ? colors : chartColors,
    maxSegments,
  );
  const half = shape === "half";
  const pixel = 100 / sizes[size].px;
  const stroke = strokes[thickness];
  const radius = 50 - stroke / 2;
  const circumference = 2 * Math.PI * radius;
  const length = half ? circumference / 2 : circumference;
  /**
   * The least of the ring that a value takes: its gap, and as much again to be seen. A shorter arc would
   * draw next to nothing. The larger segments make the room, unless hundreds are all as small.
   */
  const least = (2 * GAP) / length;
  const segments = drawn.map(({ id, label }, i) => ({
    id,
    label,
    color: palette[i] as string,
    share: formatShare.format((percents[i] as number) / 100),
  }));
  const segmentOf = new Map(segments.map((segment) => [segment.id, segment]));

  const [picked, setPicked] = useOwnState(given, defaultValue ?? null, onValueChange);
  // A value alone shows which one is picked, and leaves picking to something else on the page.
  const canPick =
    legend !== "none" &&
    (onValueChange !== undefined || (given === undefined && defaultValue !== undefined));
  const selected =
    picked === null ? undefined : rows.find((row) => row.key !== null && row.key === picked);
  const pick = (row: ShareRow | undefined) => {
    if (canPick && row && row.key !== null) setPicked(row.key === picked ? null : row.key);
  };

  const pointed = hovered === null ? undefined : segmentOf.get(hovered);
  // A row that leaves the ring while hovered fires no pointerleave, and would light up again on its return.
  if (hovered !== null && !pointed) setHovered(null);
  const active = pointed ?? (selected && segmentOf.get(selected.id));
  const hover = (id: number) => ({
    onPointerEnter: () => setHovered(id),
    onPointerLeave: () => setHovered(null),
  });

  // Plain segments are dashes of one circle, which CSS moves. What has round ends or an outline is a path.
  const paths = corner === "round" || patterns;
  const motion = useChartMotion([values.map((value) => value / sum)], {
    ref: ringRef,
    series: ["share"],
    keys: drawn.map(({ id }) => String(id)),
    animate: paths ? "change" : "none",
    duration: 150,
  });
  const handOver = (id: number) =>
    canPick && id !== OTHER_SHARE && "cursor-(--glowyx-cursor-action,pointer)";
  const markOf = (id: number) => ({
    "data-slot": "donut-chart-segment",
    "data-dimmed": active && active.id !== id ? "" : undefined,
    ...hover(id),
    onClick: canPick ? () => pick(drawn.find((row) => row.id === id)) : undefined,
  });
  const drawPaths = () =>
    shareAngles(motion.values[0] ?? [], {
      from: half ? -90 : 0,
      to: half ? 90 : 360,
      least: least * (half ? 180 : 360),
    }).map((arc, i) => {
      const { id, color } = segments[i] as (typeof segments)[number];
      const look = patterns
        ? patternMark({ id: patternId, index: i, color, patterns })
        : {
            className: "fill-(--chart-color) forced-colors:fill-[CanvasText]",
            style: colorOf(color),
          };
      return (
        <path
          key={id}
          {...markOf(id)}
          d={arcPath({
            ...arc,
            inner: 50 - stroke,
            // Half of an outline lies outside of its segment.
            outer: patterns ? 49.5 : 50,
            gap: segments.length > 1 ? (patterns ? 1.75 : GAP) : 0,
            corner: corner === "round" ? Math.min(CORNER, stroke / 2) : 0,
          })}
          className={cn(segmentClasses, handOver(id), look.className)}
          style={look.style}
        />
      );
    });
  const drawCircles = () =>
    ringDashes(
      values.map((value) => Math.max(value / sum, least)),
      // A half ring ends without a gap.
      half && segments.length > 1 ? length + GAP : length,
      GAP,
    ).map(({ length, offset }, i) => {
      const { id, color } = segments[i] as (typeof segments)[number];
      return (
        <circle
          key={id}
          {...markOf(id)}
          cx={50}
          cy={50}
          r={radius}
          strokeWidth={stroke}
          // A circle's dashes begin at 3 o'clock.
          transform={half ? "rotate(180 50 50)" : undefined}
          className={cn(
            "fill-none stroke-(--chart-color) transition-[stroke-dasharray,stroke-dashoffset,opacity] duration-150 data-dimmed:opacity-35 motion-reduce:transition-none forced-colors:stroke-[CanvasText]",
            handOver(id),
          )}
          style={{
            ...colorOf(color),
            strokeDasharray: `${round(length)} ${round(circumference - length)}`,
            strokeDashoffset: -round(offset),
          }}
        />
      );
    });

  const hasData = rows.some((row) => row.value !== null);
  const total = formatValue.format(sum);
  const largest = segments[values.indexOf(Math.max(...values))];
  const shown = active ?? (center === "largest" ? largest : undefined);
  const headline = shown ? shown.share : total;
  // The texts in the middle go with the hole. A half ring is narrower where the number stands.
  const hole = (50 - stroke) / HOLE;
  const tight = thickness === "thick";
  // In percent of the ring's width. In a thick ring two lines are nearly as high as the hole.
  const textSize = half
    ? Math.min((70 * hole) / headline.length, 13.5 * hole)
    : Math.min((88 * hole) / headline.length, tight ? 14 : 100);
  const own = children !== undefined && children !== null && typeof children !== "boolean";

  const table = (
    <ChartShareTable
      slot="donut-chart"
      label={label}
      rows={rows.map((row) => {
        const segment = segmentOf.get(row.id);
        return {
          id: row.id,
          label: row.label,
          value: row.value === null ? null : formatValue.format(row.value),
          share: segment?.share,
          color: segment?.color,
          pattern: patterns && segment ? segments.indexOf(segment) : undefined,
          canPick: canPick && row.key !== null,
        };
      })}
      head={[indexLabel ?? index, series.label, shareLabel]}
      noValueLabel={noValueLabel}
      totalLabel={totalLabel}
      total={total}
      patterns={{ id: patternId, patterns, pixel }}
      size={size}
      padded={canPick || given !== undefined}
      picked={selected?.id}
      onPick={canPick ? (id) => pick(rows.find((row) => row.id === id)) : undefined}
      onHover={setHovered}
    />
  );

  return usePart(
    "figure",
    "donut-chart",
    cn(
      "relative @container min-w-0 break-inside-avoid",
      // By itself it is as wide as its ring, so that it can stand in a table row.
      legend === "none" && [sizes[size].alone, "max-w-full"],
    ),
    {
      ...props,
      children: hasData ? (
        <>
          <div
            data-slot="donut-chart-body"
            className={cn(
              "flex flex-col items-center gap-(--glowyx-donut-chart-gap,--spacing(4))",
              legend === "end" && "@sm:flex-row",
            )}
          >
            <div
              ref={ringRef}
              data-slot="donut-chart-ring"
              className={cn("relative w-full", sizes[size].ring)}
            >
              <svg
                data-slot="donut-chart-svg"
                aria-hidden="true"
                viewBox={half ? "0 0 100 50" : "0 0 100 100"}
                className={cn(
                  !half && !paths && "-rotate-90",
                  "block w-full",
                  half ? "aspect-2/1" : "aspect-square",
                )}
              >
                {patterns ? <PatternDefs id={patternId} colors={palette} pixel={pixel} /> : null}
                {paths ? <g transform="translate(50 50)">{drawPaths()}</g> : drawCircles()}
              </svg>
              {center === "none" && !own ? null : (
                <div
                  data-slot="donut-chart-center"
                  // The table has these texts too. Your own may be nowhere else.
                  aria-hidden={own ? undefined : "true"}
                  className={cn(
                    "@container pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center",
                    // On the base line of the half ring, where the hole is widest.
                    half && "justify-end",
                    own && "[&>*]:pointer-events-auto",
                  )}
                >
                  {own ? (
                    children
                  ) : (
                    <>
                      {/* The hole is 64% of the ring: a total longer than seven characters shrinks to stay inside it. */}
                      <bdi
                        data-slot="donut-chart-center-value"
                        className={cn(
                          "whitespace-nowrap font-semibold text-2xl tabular-nums",
                          half && "leading-none",
                        )}
                        style={{
                          fontSize: `min(var(--text-2xl, 1.5rem), ${round(textSize)}cqi)`,
                        }}
                        suppressHydrationWarning
                      >
                        {headline}
                      </bdi>
                      {/* The legend shows a segment's name whole, so it may be cut here. Nothing else shows the total's label, so a long one shrinks instead: it wraps, so by the root of its length. */}
                      <span
                        data-slot="donut-chart-center-label"
                        className={cn(
                          "wrap-break-word text-muted-foreground text-xs",
                          labelWidths[thickness],
                          shown && (half || tight ? "line-clamp-1" : "line-clamp-2"),
                          // Too small to be read in a ring under 6rem, which has no legend beside it.
                          legend === "none" && "@max-[6rem]:hidden",
                        )}
                        style={
                          shown
                            ? undefined
                            : {
                                fontSize: `min(var(--text-xs, 0.75rem), ${round((36 * hole) / Math.sqrt(totalLabel.length))}cqi)`,
                              }
                        }
                      >
                        {shown ? shown.label : totalLabel}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
            {legend === "none" ? (
              // A table never shrinks below its content, so the box around it does the hiding.
              <div data-slot="donut-chart-hidden" className="sr-only">
                {table}
              </div>
            ) : (
              table
            )}
          </div>
          {description ? (
            <p
              data-slot="donut-chart-description"
              id={descriptionId}
              className="sr-only"
              suppressHydrationWarning
            >
              {description}
            </p>
          ) : null}
        </>
      ) : (
        <div
          data-slot="donut-chart-body"
          className={cn(
            "wrap-anywhere flex items-center justify-center text-center text-muted-foreground text-sm",
            sizes[size].empty[shape],
          )}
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
) => ReactElement;
