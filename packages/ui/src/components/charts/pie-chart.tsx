"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useId,
  useRef,
  useState,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { arcPath } from "../../lib/arc-path.js";
import { seriesStyle, shadeOf } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import {
  isDrawn,
  pieArcs,
  pieBox,
  pieMarks,
  placeNames,
  readSlices,
  sliceColors,
  writeShares,
} from "../../lib/pie-chart-layout.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";
import { PatternDefs, patternMark } from "./chart-patterns.js";

// Physical sides: text-left text-right. A name stands at the side of the pie where its slice is, on every page.

export interface PieChartOwnProps<T extends object = object> extends ChartFigureProps {
  /** One row for each slice. */
  data: readonly T[];
  /** The field that names the slices. */
  index: LabelKey<T>;
  /** The number field, and its header in the table. */
  series: Omit<ChartSeries<NumericKey<T>>, "color">;
  /** A colour for each row of `data`, in order. A shorter list goes to the slices as drawn, and starts again. */
  colors?: readonly string[] | undefined;
  /** A whole disc from the top, or its upper half from left to right. Default "full". */
  shape?: "full" | "half" | undefined;
  /**
   * Beside the slices with a line to each, on them where they are wide enough, or in a legend. Names without room beside
   * the pie are in the legend, too. Default "outside".
   */
  labels?: "outside" | "inside" | "legend" | undefined;
  /** What stands at a slice. Without its name, the legend has it. Default "name-share". */
  labelText?: "name" | "value" | "share" | "name-share" | undefined;
  /** How many slices to draw before the rest, the smallest, merge into Other. A single one left keeps its name. Default 5. */
  maxSegments?: number | undefined;
  /** Default "Other". */
  otherLabel?: string | undefined;
  /** The slices in the order of the data, or the largest first. Default "data". */
  sort?: "data" | "value" | undefined;
  /** The slices to pull out, by their text in the index field or by `idKey`. */
  explode?: readonly string[] | undefined;
  /** Whether slices differ by pattern as well as by colour. In forced colours they always do. Default false. */
  patterns?: boolean | undefined;
  /** The picked slice, by its text in the index field or by `idKey`. With it or `onValueChange` the names are buttons. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked slice, and with null when it is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The field that tells slices apart, where two have the same name. Default the index field. */
  idKey?: LabelKey<T> | undefined;
  /** Header of the shares. Default "Share". */
  shareLabel?: string | undefined;
  /** Name of the table's last row. Default "Total". */
  totalLabel?: string | undefined;
  /** The summary for screen readers, with places for {name} and {share}. Default "{name} is the largest with {share}.". */
  largestLabel?: string | undefined;
}

export type PieChartProps<T extends object = object> = PieChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<PieChartOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: Omit<ChartSeries, "color">;
    idKey?: string | undefined;
  };

const slot = "pie-chart";

const rem = (px: number) => `${round(px / 16)}rem`;

/** From which width of the chart on names stand beside the pie, as in `pieBox`, and a legend beside it. */
const sizes = {
  sm: { beside: "@xs:block", below: "@xs:hidden", row: "@sm:flex-row" },
  md: { beside: "@md:block", below: "@md:hidden", row: "@sm:flex-row" },
  lg: { beside: "@xl:block", below: "@xl:hidden", row: "@lg:flex-row" },
} as const;

const clamps = ["line-clamp-1", "line-clamp-2", "line-clamp-3"] as const;

const Chart = forwardRef<HTMLElement, ErasedProps>(function PieChart(
  {
    data,
    index,
    series,
    colors,
    shape = "full",
    labels = "outside",
    labelText = "name-share",
    maxSegments = 5,
    otherLabel = "Other",
    sort = "data",
    explode = [],
    patterns = false,
    value,
    defaultValue,
    onValueChange,
    idKey = index,
    shareLabel = "Share",
    totalLabel = "Total",
    largestLabel = "{name} is the largest with {share}.",
    size = "md",
    format,
    locale: givenLocale,
    indexLabel,
    noValueLabel = "No data",
    animate,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const patternsId = useId();
  const locale = useFormatLocale(givenLocale);
  const { given, rows, slices, values, sum } = readSlices(data, {
    index,
    idKey,
    key: series.key,
    sort,
    max: maxSegments,
    other: otherLabel,
  });

  const number = exactFormat(
    given.map((slice) => slice.value),
    locale,
    format,
  );
  const written = writeShares(values, locale);

  const palette = sliceColors(slices, data.length, colors);

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const canPick = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const pick = (id: string) => setPicked(id === picked ? null : id);
  const pickedAt = picked === null ? -1 : slices.findIndex(({ id }) => id === picked);
  /** The slice that a Chart Panel around the chart points at. */
  const [shown, setShown] = useState<number | null>(null);
  const front = shown ?? pickedAt;
  const dimmed = (i: number) => front >= 0 && front !== i;

  const classes = sizes[size];
  const half = shape === "half";
  const box = pieBox(size, half);
  const { radius, width, height, top } = box;

  const svgRef = useRef<SVGSVGElement>(null);
  const motion = useChartMotion([values], {
    ref: svgRef,
    series: [series.key],
    keys: slices.map(({ row }) => String(row)),
    animate,
  });
  const drawn = pieArcs(motion.values[0] ?? [], half, motion.reveal);

  const hasName = labelText.startsWith("name");
  const marks = pieMarks(
    slices,
    slices.map(({ name, value }, i) => ({
      name: hasName ? name : undefined,
      text:
        labelText === "name"
          ? undefined
          : labelText === "value"
            ? number.format(value)
            : written[i],
    })),
    { half, radius, explode, picked: pickedAt, inside: labels === "inside" },
  );

  const outer = labels === "legend" ? [] : marks.filter(({ inside }) => !inside);
  // The names are buttons, and have to say whose slice it is: a text on the slice does neither.
  const needsLegend = labels === "legend" || !hasName || (canPick && outer.length < marks.length);
  const places = placeNames(outer, box, canPick ? 24 : 0);
  const placed = places ?? [];
  const always = needsLegend || !places;
  const pressable = canPick && !always;
  const plotHalf = rem(width / 2);

  const total = number.format(sum);
  const textOf = (each: number | null) => (each === null ? noValueLabel : number.format(each));
  const keyed = (texts: (i: number) => string) =>
    Object.fromEntries(slices.map(({ row }, i) => [String(row), texts(i)]));
  const largest = values.indexOf(Math.max(...values));

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      empty={slices.length === 0}
      summaryText={
        slices[largest] &&
        fillTemplate(largestLabel, {
          name: slices[largest].name,
          share: written[largest] as string,
        })
      }
      table={{
        head: [indexLabel ?? index, series.label, shareLabel],
        rows: rows.map(({ row, name, value }) => ({
          header: name,
          cells: [textOf(value), written[slices.findIndex((slice) => slice.row === row)] ?? ""],
        })),
        foot: { header: totalLabel, cells: [total, writeShares([1], locale)[0] as string] },
      }}
      handle={{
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
        // A row that was merged is part of the last slice.
        show: (row) => {
          const at = slices.findIndex((slice) => slice.row === row);
          setShown(at < 0 ? slices.length - 1 : at);
        },
        hide: () => setShown(null),
      }}
    >
      <div
        data-slot={`${slot}-body`}
        className={cn(
          "relative flex min-w-0 flex-col items-center justify-center gap-x-(--glowyx-pie-chart-gap,--spacing(6)) gap-y-3",
          placed.length === 0 && always && classes.row,
        )}
      >
        <div
          data-slot={`${slot}-plot`}
          aria-hidden="true"
          className="relative max-w-full shrink-0"
          style={{ width: rem(width) }}
        >
          <svg
            ref={svgRef}
            data-slot={`${slot}-svg`}
            aria-hidden="true"
            viewBox={`${-width / 2} ${top} ${width} ${height}`}
            // A slice that is pulled out far may stand a little over the edge.
            className="block h-auto w-full overflow-visible"
          >
            <PatternDefs id={patternsId} colors={palette} />
            {marks.map(({ i, row, id, push }) => {
              const mark = patternMark({
                id: patternsId,
                index: i,
                color: palette[i] as string,
                patterns,
              });
              const arc = drawn[i] ?? { start: 0, end: 0 };
              return (
                // biome-ignore lint/a11y/noStaticElementInteractions: a shortcut for a pointer; the names are the buttons
                <path
                  key={row}
                  data-slot={`${slot}-slice`}
                  data-dimmed={dimmed(i) ? "" : undefined}
                  d={arcPath({ ...arc, inner: 0, outer: radius, gap: slices.length > 1 ? 2 : 0 })}
                  className={cn(
                    mark.className,
                    "transition-[transform,opacity] duration-150 data-dimmed:opacity-35 motion-reduce:transition-none",
                    canPick && "cursor-(--glowyx-cursor-action,pointer)",
                  )}
                  style={{ ...mark.style, transform: `translate(${push.x}px, ${push.y}px)` }}
                  onClick={canPick ? () => pick(id) : undefined}
                />
              );
            })}
            {placed.length > 0 ? (
              <g data-slot={`${slot}-leaders`} className={cn("hidden", classes.beside)}>
                {placed.map(({ row, leader }) => (
                  <path
                    key={row}
                    data-slot={`${slot}-leader`}
                    d={leader}
                    className="fill-none stroke-muted-foreground/60 forced-colors:stroke-[CanvasText]"
                  />
                ))}
              </g>
            ) : null}
          </svg>
          {marks.map(({ i, row, inside, x, y, parts }) =>
            inside ? (
              <span
                key={row}
                data-slot={`${slot}-inside`}
                className={cn(
                  "pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col whitespace-nowrap text-center font-medium text-(--chart-text) tabular-nums [print-color-adjust:exact] forced-colors:rounded-sm forced-colors:bg-[Canvas] forced-colors:px-1 forced-colors:text-[CanvasText]",
                  patterns && "rounded-sm bg-card px-1",
                )}
                style={
                  {
                    left: `${round(50 + (x / width) * 100)}%`,
                    top: `${round(((y - top) / height) * 100)}%`,
                    // A slice that fades is hardly darker or lighter than the card.
                    "--chart-text":
                      patterns || dimmed(i)
                        ? "var(--card-foreground)"
                        : shadeOf(palette[i] as string, 0).text,
                  } as CSSProperties
                }
              >
                {parts.name === undefined ? null : <bdi>{parts.name}</bdi>}
                {parts.text ? <bdi suppressHydrationWarning>{parts.text}</bdi> : null}
              </span>
            ) : null,
          )}
        </div>
        {placed.map(({ row, id, parts, side, lines, top }) => {
          const Tag = pressable ? "button" : "span";
          return (
            <Tag
              key={row}
              data-slot={`${slot}-label`}
              {...(pressable
                ? {
                    type: "button" as const,
                    "aria-pressed": id === picked,
                    onClick: () => pick(id),
                  }
                : { "aria-hidden": true })}
              className={cn(
                "absolute hidden -translate-y-1/2",
                classes.beside,
                side > 0 ? "text-left" : "text-right",
                pressable &&
                  "group/label min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              )}
              style={{
                top: rem(top),
                maxWidth: `calc(50% - ${plotHalf})`,
                [side > 0 ? "left" : "right"]: `calc(50% + ${plotHalf})`,
              }}
            >
              {parts.name === undefined ? null : (
                <span
                  data-slot={`${slot}-name`}
                  className={cn(
                    "wrap-break-word text-foreground underline-offset-2 group-hover/label:underline group-aria-pressed/label:underline",
                    clamps[lines - 1],
                  )}
                >
                  <bdi>{parts.name}</bdi>
                </span>
              )}
              {/* Between the two words of a button's name. */ " "}
              {parts.text ? (
                <span
                  data-slot={`${slot}-share`}
                  className="block text-muted-foreground tabular-nums"
                >
                  <bdi suppressHydrationWarning>{parts.text}</bdi>
                </span>
              ) : null}
            </Tag>
          );
        })}
        {always || placed.length > 0 ? (
          <ChartLegend
            // The table for screen readers says the same. Buttons have to be reached.
            aria-hidden={canPick ? undefined : true}
            series={slices.map(({ row, name }, i) => ({
              key: String(row),
              label: name,
              color: palette[i],
            }))}
            values={keyed((i) => number.format(values[i] as number))}
            shares={keyed((i) => written[i] as string)}
            label={indexLabel ?? index}
            valueLabel={series.label}
            shareLabel={shareLabel}
            swatch="bar"
            mode={canPick ? "select" : "static"}
            value={pickedAt < 0 ? null : String(slices[pickedAt]?.row)}
            onValueChange={(key) =>
              setPicked(slices.find(({ row }) => String(row) === key)?.id ?? null)
            }
            className={cn(
              // Plain samples for plain slices, and the slices' patterns where there are no colours.
              !patterns &&
                "not-forced-colors:[&_[data-slot=chart-swatch]]:bg-(--chart-color) not-forced-colors:[&_[data-slot=chart-swatch]]:bg-none",
              !always && classes.below,
            )}
          />
        ) : null}
      </div>
    </ChartFigure>
  );
});

/** Two to six parts of a whole as slices, each with its name beside it. */
export const PieChart = Chart as unknown as <T extends object>(
  props: PieChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
