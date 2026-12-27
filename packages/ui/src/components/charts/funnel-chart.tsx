"use client";

import { cn } from "cn";
import { TrendingDownIcon } from "lucide-react";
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
import { noValueFill } from "../../lib/chart-color-scale.js";
import { seriesStyle } from "../../lib/chart-marks.js";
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
import {
  type FunnelSpan,
  funnelSpans,
  funnelTexts,
  jointPath,
  totalOf,
} from "../../lib/funnel-chart-steps.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend, ChartSwatch } from "./chart-legend.js";

export interface FunnelChartOwnProps<T extends object = object>
  extends Omit<ChartFigureProps, "summary" | "indexLabel"> {
  /** One row for each step, in their order. */
  data: readonly T[];
  /** The field that names the steps. */
  index: LabelKey<T>;
  /** The number field, or two or three of them that split each step. */
  series: ChartSeries<NumericKey<T>> | readonly ChartSeries<NumericKey<T>>[];
  /** Bars by themselves, or joined by curves or by straight sides. Default "bars". */
  shape?: "bars" | "smooth" | "steps" | undefined;
  /** Whether the steps run down or along the line. Under 28rem of width they always run down. Default "vertical". */
  orientation?: "vertical" | "horizontal" | undefined;
  /** Which share of people to write: of the step before, of the first step, both or none. Default "previous". */
  rate?: "previous" | "first" | "both" | "none" | undefined;
  /** Bars around a middle line, or all from one edge, which is easier to compare. Default "center". */
  align?: "center" | "start" | undefined;
  /** Marks the step before which the most are lost. Default false. */
  highlightDrop?: boolean | undefined;
  /** The picked step, by its text in the index field or by `idKey`. With it or `onValueChange` the names are buttons. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked step, and with null when it is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The field that tells steps apart, where two have the same name. Default the index field. */
  idKey?: LabelKey<T> | undefined;
  /** What a share is of, with places for {rate} and {name}. Default "{rate} of {name}". */
  rateLabel?: string | undefined;
  /** How many were lost since the step before. Default "{count} lost". */
  dropLabel?: string | undefined;
  /** How many joined, where a step is larger than the one before. Default "{count} more". */
  gainLabel?: string | undefined;
  /** The words of the loss that `highlightDrop` marks. Default "Largest loss: {count}". */
  largestDropLabel?: string | undefined;
}

export type FunnelChartProps<T extends object = object> = FunnelChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<FunnelChartOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: ChartSeries | readonly ChartSeries[];
    idKey?: string | undefined;
  };

const slot = "funnel-chart";

/** The least height of a step that lies, and the height of the bars where they stand. */
const barSizes = {
  sm: "min-h-(--glowyx-funnel-chart-step-height,--spacing(8))",
  md: "min-h-(--glowyx-funnel-chart-step-height,--spacing(11))",
  lg: "min-h-(--glowyx-funnel-chart-step-height,--spacing(16))",
} as const;
const standingSizes = {
  sm: "@md:h-(--glowyx-funnel-chart-bar-height,--spacing(24)) @md:min-h-0",
  md: "@md:h-(--glowyx-funnel-chart-bar-height,--spacing(44)) @md:min-h-0",
  lg: "@md:h-(--glowyx-funnel-chart-bar-height,--spacing(72)) @md:min-h-0",
} as const;

/** This many steps fit side by side at 28rem. */
const ABREAST = 6;

const Chart = forwardRef<HTMLElement, ErasedProps>(function FunnelChart(
  {
    data,
    index,
    series: given,
    shape = "bars",
    orientation = "vertical",
    rate = "previous",
    align = "center",
    highlightDrop = false,
    value,
    defaultValue,
    onValueChange,
    idKey = index,
    rateLabel = "{rate} of {name}",
    dropLabel = "{count} lost",
    gainLabel = "{count} more",
    largestDropLabel = "Largest loss: {count}",
    size = "md",
    format,
    locale: givenLocale,
    noValueLabel = "No data",
    animate,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const series = Array.isArray(given) ? (given as readonly ChartSeries[]) : [given as ChartSeries];
  const split = series.length > 1;
  const names = data.map((row) => labelOf(row, index));
  const ids = data.map((row) => labelOf(row, idKey));
  const values = series.map(({ key }) => data.map((row) => readValue(row, key)));

  const totals = names.map((_, row) => totalOf(values, row));
  const number = exactFormat([...values.flat(), ...totals], locale, format);

  const listRef = useRef<HTMLOListElement>(null);
  const motion = useChartMotion(values, {
    ref: listRef,
    series: series.map(({ key }) => key),
    keys: ids,
    animate,
  });
  const spans = funnelSpans(motion.values, names.length, align, motion.reveal);

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const canPick = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  /** The step that a Chart Panel around the chart points at. */
  const [shown, setShown] = useState<number | null>(null);
  const front = shown ?? (picked === null ? -1 : ids.indexOf(picked));

  const standing = orientation === "horizontal";
  const joined = shape !== "bars";
  const gap =
    rate === "previous" || rate === "both"
      ? "var(--glowyx-funnel-chart-gap,1.5rem)"
      : joined
        ? "var(--glowyx-funnel-chart-gap,1rem)"
        : "var(--glowyx-funnel-chart-gap,0.25rem)";
  const crowd = standing && names.length > ABREAST ? names.length / ABREAST : 1;

  const steps = funnelTexts(names, values, {
    parts: split ? series.map(({ label }) => label) : [],
    noValueLabel,
    locale,
    write: number.format,
    rate,
    highlightDrop,
    rateLabel,
    dropLabel,
    gainLabel,
    largestDropLabel,
  });

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      empty={totals.every((total) => total === null)}
      handle={{
        label: props.label,
        rows: names,
        values,
        visible: names.map((_, row) => row),
        series: series.map(({ key, label, color }, s) => ({
          ...seriesStyle(s, color),
          key,
          label,
          index: s,
          hidden: false,
          dimmed: false,
          muted: false,
          axis: "start",
          swatch: "bar",
        })),
        show: setShown,
        hide: () => setShown(null),
      }}
    >
      {split ? <ChartLegend series={series} swatch="bar" /> : null}
      {/* As wide as six steps, so that its queries know when more of them are too narrow to stand side by side. */}
      <div
        data-slot={`${slot}-body`}
        className="@container min-w-0"
        style={crowd > 1 ? { width: `${round(100 / crowd)}%` } : undefined}
      >
        <ol
          ref={listRef}
          // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
          role="list"
          data-slot={`${slot}-steps`}
          className={cn(
            "grid list-none grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-4 gap-y-(--chart-gap)",
            standing &&
              "@md:auto-cols-fr @md:grid-flow-col @md:grid-cols-none @md:gap-x-[calc(var(--chart-gap)*1.5)]",
          )}
          style={
            {
              "--chart-gap": gap,
              ...(crowd > 1 ? { width: `${round(crowd * 100)}%` } : {}),
            } as CSSProperties
          }
        >
          {steps.map((step, row) => {
            const id = ids[row] as string;
            const joins = joined && row > 0 && step.total !== null && totals[row - 1] !== null;
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: a step is its place, and names may repeat
                key={row}
                data-slot={`${slot}-step`}
                data-dimmed={front >= 0 && front !== row ? "" : undefined}
                className={cn(
                  "group/step relative col-span-full grid grid-cols-subgrid",
                  standing && "@md:col-auto @md:flex @md:flex-col @md:gap-2",
                )}
              >
                <div
                  data-slot={`${slot}-text`}
                  className={cn(
                    "wrap-anywhere min-w-0 self-center",
                    size === "sm" ? "text-xs" : "text-sm",
                    standing && "@md:grow @md:self-stretch",
                    // A name may use the room over the gap beside its bar.
                    standing &&
                      row < names.length - 1 &&
                      "@md:-me-[calc(var(--chart-gap)*1.5-0.5rem)]",
                  )}
                >
                  {canPick ? (
                    <button
                      type="button"
                      data-slot={`${slot}-name`}
                      aria-pressed={id === picked}
                      // The whole step can be pressed.
                      className="wrap-anywhere -mx-1 min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm px-1 text-start font-medium text-foreground underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring aria-pressed:underline"
                      onClick={() => setPicked(id === picked ? null : id)}
                    >
                      {step.name}
                    </button>
                  ) : (
                    <span data-slot={`${slot}-name`} className="font-medium text-foreground">
                      {step.name}
                    </span>
                  )}
                  <span data-slot={`${slot}-words`} className="sr-only" suppressHydrationWarning>
                    {`: ${step.words}`}
                  </span>
                  <span
                    aria-hidden="true"
                    data-slot={`${slot}-numbers`}
                    className="flex flex-wrap items-baseline gap-x-2 text-muted-foreground text-xs"
                  >
                    <bdi
                      data-slot={`${slot}-value`}
                      className={cn(
                        "tabular-nums",
                        step.total !== null && "font-semibold text-foreground",
                        size !== "sm" && "text-sm",
                      )}
                      suppressHydrationWarning
                    >
                      {step.written}
                    </bdi>
                    {step.parts.map((text, s) => (
                      <span
                        key={series[s]?.key}
                        data-slot={`${slot}-part`}
                        className="inline-flex items-center gap-1 tabular-nums"
                      >
                        <ChartSwatch swatch="bar" index={s} color={series[s]?.color} />
                        <bdi suppressHydrationWarning>{text}</bdi>
                      </span>
                    ))}
                    {step.first ? (
                      <span data-slot={`${slot}-share`} className="tabular-nums">
                        <bdi suppressHydrationWarning>{step.first.words ?? step.first.text}</bdi>
                      </span>
                    ) : null}
                    {step.change ? (
                      <span
                        data-slot={`${slot}-change`}
                        className={cn(
                          "tabular-nums",
                          step.isLargest &&
                            "inline-flex items-center gap-1 rounded-sm border border-transparent bg-warning px-1 font-medium text-warning-foreground [print-color-adjust:exact]",
                        )}
                      >
                        {step.isLargest ? (
                          <TrendingDownIcon
                            data-slot={`${slot}-icon`}
                            className="size-3 shrink-0"
                          />
                        ) : null}
                        <bdi suppressHydrationWarning>{step.change}</bdi>
                      </span>
                    ) : null}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  data-slot={`${slot}-plot`}
                  className={cn(
                    "pointer-events-none relative min-w-0",
                    barSizes[size],
                    standing && standingSizes[size],
                  )}
                >
                  {step.total === null ? (
                    <span
                      data-slot={`${slot}-missing`}
                      className={cn(
                        "absolute inset-0 rounded-sm border border-border border-dashed [print-color-adjust:exact]",
                        noValueFill,
                      )}
                    />
                  ) : (
                    (spans[row] ?? []).map((span, s) => {
                      const { key, color } = series[s] as ChartSeries;
                      const style = seriesStyle(s, color);
                      // A step of nobody keeps one hairline.
                      if (!(span.size > 0) && !(s === 0 && !(step.total as number))) return null;
                      // One colour deepens from step to step. Those of a split have to match the legend.
                      const share = 72 + (28 * (row + 1)) / names.length;
                      return (
                        <span
                          key={key}
                          data-slot={`${slot}-bar`}
                          data-series={key}
                          className={cn(
                            "absolute inset-y-0 start-(--chart-at) min-h-0.5 w-(--chart-size) min-w-0.5 transition-opacity duration-150 [print-color-adjust:exact] group-data-dimmed/step:opacity-35 motion-reduce:transition-none",
                            style.fill,
                            !joined && "rounded-[calc(var(--radius)/4)]",
                            standing &&
                              "@md:start-0 @md:top-auto @md:bottom-(--chart-at) @md:h-(--chart-size) @md:w-full",
                          )}
                          style={
                            {
                              ...colorOf(
                                split
                                  ? style.color
                                  : `color-mix(in oklab, ${style.color} ${round(share)}%, var(--card, Canvas))`,
                              ),
                              "--chart-at": `${span.at}%`,
                              "--chart-size": `${span.size}%`,
                            } as CSSProperties
                          }
                        />
                      );
                    })
                  )}
                  {row > 0 && (joins || step.previous) ? (
                    <span
                      data-slot={`${slot}-joint`}
                      className={cn(
                        "absolute inset-x-0 bottom-full flex h-(--chart-gap) items-center",
                        align === "center" && "justify-center",
                        standing &&
                          "@md:inset-x-auto @md:inset-y-0 @md:end-full @md:h-auto @md:w-[calc(var(--chart-gap)*1.5)] @md:justify-center",
                        standing && align === "start" && "@md:items-end",
                      )}
                    >
                      {joins ? (
                        <svg
                          aria-hidden="true"
                          data-slot={`${slot}-flow`}
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="absolute inset-0 block size-full transition-opacity duration-150 group-data-dimmed/step:opacity-35 motion-reduce:transition-none rtl:-scale-x-100"
                        >
                          {series.map(({ key, color }, s) => (
                            <path
                              key={key}
                              data-slot={`${slot}-flow-part`}
                              data-series={key}
                              d={jointPath(
                                spans[row - 1]?.[s] as FunnelSpan,
                                spans[row]?.[s] as FunnelSpan,
                                shape === "smooth",
                              )}
                              vectorEffect="non-scaling-stroke"
                              // Drawn from top to bottom, and turned to run along the line.
                              className={cn(
                                "fill-(--chart-color) [fill-opacity:0.28] forced-colors:fill-none forced-colors:stroke-[CanvasText]",
                                standing &&
                                  "@md:[transform-origin:50px_50px] @md:[transform:rotate(-90deg)]",
                              )}
                              style={colorOf(seriesStyle(s, color).color)}
                            />
                          ))}
                        </svg>
                      ) : null}
                      {step.previous ? (
                        <bdi
                          data-slot={`${slot}-rate`}
                          className={cn(
                            "relative whitespace-nowrap rounded-full border px-1.5 font-medium text-xs tabular-nums [print-color-adjust:exact]",
                            step.isLargest
                              ? "border-transparent bg-warning text-warning-foreground"
                              : "border-border bg-card text-muted-foreground",
                          )}
                          suppressHydrationWarning
                        >
                          {step.previous.text}
                        </bdi>
                      ) : null}
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </ChartFigure>
  );
});

/** How many get through each step, and where the most are lost. */
export const FunnelChart = Chart as unknown as <T extends object>(
  props: FunnelChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
