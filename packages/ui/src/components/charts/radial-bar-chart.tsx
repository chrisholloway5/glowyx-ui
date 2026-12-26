"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  Fragment,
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
import { seriesStyle } from "../../lib/chart-marks.js";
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
import { sliceColors } from "../../lib/pie-chart-layout.js";
import {
  NAME_SPACE,
  namesFrom,
  type Ring,
  type RingSweep,
  readRings,
  ringArcs,
  ringBox,
  ringMax,
} from "../../lib/radial-bar-rings.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";
import { PatternDefs, patternMark } from "./chart-patterns.js";

// Physical sides: text-right. The rings begin at the top and run clockwise on every page, as a clock does, and the names
// end where they begin.

export interface RadialBarChartOwnProps<T extends object = object> extends ChartFigureProps {
  /** One row for each ring, the first outside. Past eight, the smallest merge into one. */
  data: readonly T[];
  /** The field that names the rings. */
  index: LabelKey<T>;
  /** The number field, or up to three that stand behind each other on one ring. */
  series: ChartSeries<NumericKey<T>> | readonly ChartSeries<NumericKey<T>>[];
  /** What a full ring stands for. Default the end of an axis over the values. */
  max?: number | undefined;
  /** How far round the rings go, in degrees from the top. Default 270. */
  sweep?: RingSweep | undefined;
  /**
   * Where the rings begin, or in a legend. Names without room beside the rings are in the legend, too, and so are all with
   * a sweep of 360. Default "start".
   */
  labels?: "start" | "legend" | undefined;
  /** How much of its room a ring fills. Default "md". */
  thickness?: "thin" | "md" | "thick" | undefined;
  /** The ends of the rings. Default "round". */
  corner?: "square" | "round" | undefined;
  /** A colour for each ring, or one for each series. Several series always have their own. Default "row". */
  colorBy?: "row" | "series" | undefined;
  /** A colour for each row of `data`, in order. */
  colors?: readonly string[] | undefined;
  /** What stands in the middle, such as a total. */
  center?: { value: string; label?: string | undefined } | undefined;
  /** The name of the ring of all rows past the seventh, where there are more than eight. Default "Other". */
  otherLabel?: string | undefined;
  /** The picked ring, by its text in the index field or by `idKey`. With it or `onValueChange` the names are buttons. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked ring, and with null when it is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The field that tells rings apart, where two have the same name. Default the index field. */
  idKey?: LabelKey<T> | undefined;
  /** The summary for screen readers, with places for {name} and {value}. Default "{name} is the largest with {value}.". */
  largestLabel?: string | undefined;
}

export type RadialBarChartProps<T extends object = object> = RadialBarChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<RadialBarChartOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: ChartSeries | readonly ChartSeries[];
    idKey?: string | undefined;
  };

const slot = "radial-bar-chart";

const rem = (px: number) => `${round(px / 16)}rem`;

/** From which width of the chart on names stand beside the rings, as in `namesFrom`. */
const widths = {
  18: { beside: "@2xs:block", below: "@2xs:hidden" },
  20: { beside: "@xs:block", below: "@xs:hidden" },
  24: { beside: "@sm:block", below: "@sm:hidden" },
  28: { beside: "@md:block", below: "@md:hidden" },
  32: { beside: "@lg:block", below: "@lg:hidden" },
  36: { beside: "@xl:block", below: "@xl:hidden" },
} as const;

const valueTexts = { sm: "text-lg", md: "text-2xl", lg: "text-3xl" } as const;

/** Plain samples for plain rings, and the rings' patterns where there are no colours. */
const plainSwatches =
  "not-forced-colors:[&_[data-slot=chart-swatch]]:bg-(--chart-color) not-forced-colors:[&_[data-slot=chart-swatch]]:bg-none";

const Chart = forwardRef<HTMLElement, ErasedProps>(function RadialBarChart(
  {
    data,
    index,
    series: given,
    max: givenMax,
    sweep = 270,
    labels = "start",
    thickness = "md",
    corner = "round",
    colorBy = "row",
    colors,
    center,
    otherLabel = "Other",
    value,
    defaultValue,
    onValueChange,
    idKey = index,
    largestLabel = "{name} is the largest with {value}.",
    size = "md",
    format,
    locale: givenLocale,
    indexLabel = index,
    noValueLabel = "No data",
    animate,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const id = useId().replace(/[^\w-]/g, "_");
  const locale = useFormatLocale(givenLocale);
  const series = ([] as ChartSeries[]).concat(given).slice(0, 3);
  const keys = series.map(({ key }) => key);
  const rings = readRings(data, { index, idKey, keys, other: otherLabel });
  const max = ringMax(rings, givenMax);

  const all = keys.map((key) => data.map((each) => readValue(each, key)));
  const number = exactFormat(all.flat(), locale, format);
  const textOf = (each: number | null) => (each === null ? noValueLabel : number.format(each));
  /** A ring's numbers: those of all its parts, in the order in which they follow each other. Also what can't be drawn. */
  const written = ({ row, values }: Ring) =>
    (row < 0 ? values : all.map((list) => list[row] ?? null))
      .flatMap((each) => (each === null ? [] : [number.format(each)]))
      .join(" + ") || noValueLabel;

  const byRow = colorBy === "row" && series.length === 1;
  const palette = byRow
    ? sliceColors(
        rings.map((ring) => ({ ...ring, value: ring.total })),
        data.length,
        colors,
      )
    : series.map(({ color }, s) => seriesStyle(s, color).color);

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const canPick = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const pick = (each: string) => setPicked(each === picked ? null : each);
  const pickedAt = picked === null ? -1 : rings.findIndex((ring) => ring.id === picked);
  /** The ring that a Chart Panel around the chart points at. */
  const [shown, setShown] = useState<number | null>(null);
  const front = shown ?? pickedAt;

  const svgRef = useRef<SVGSVGElement>(null);
  const motion = useChartMotion(
    series.map((_, s) => rings.map((ring) => ring.values[s] ?? null)),
    {
      ref: svgRef,
      series: keys,
      keys: rings.map(({ row }) => String(row)),
      animate,
      duration: 150,
    },
  );

  const box = ringBox({
    count: rings.length,
    size,
    sweep,
    thickness,
    center: center !== undefined,
    pressed: canPick,
  });
  const { radius, hole, left, width } = box;
  const from =
    labels === "legend" || sweep === 360
      ? null
      : namesFrom(
          rings.map((ring) => `${ring.name} ${written(ring)}`),
          box,
          canPick,
        );
  const classes = from === null ? undefined : widths[from];
  /** From the middle of the chart to the line where the rings begin. */
  const line = left - width / 2;

  const nameOf = (ring: Ring, className: string, end?: number) => {
    const Tag = canPick ? "button" : "span";
    return (
      <Tag
        data-slot={`${slot}-label`}
        {...(canPick
          ? {
              type: "button" as const,
              "aria-pressed": ring.id === picked,
              onClick: () => pick(ring.id),
            }
          : {})}
        className={cn(
          canPick &&
            "group/label min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          className,
        )}
        style={
          end === undefined
            ? undefined
            : {
                top: rem(radius - end),
                right: `calc(50% + ${rem(NAME_SPACE - line)})`,
                maxWidth: `calc(50% - ${rem(NAME_SPACE - line)})`,
              }
        }
      >
        <bdi
          data-slot={`${slot}-name`}
          className="text-foreground underline-offset-2 group-hover/label:underline group-aria-pressed/label:underline"
        >
          {ring.name}
        </bdi>{" "}
        <bdi
          data-slot={`${slot}-value`}
          className="text-muted-foreground tabular-nums"
          suppressHydrationWarning
        >
          {written(ring)}
        </bdi>
      </Tag>
    );
  };

  const totals = rings.map(({ total }) => total ?? 0);
  const largest = rings[totals.indexOf(Math.max(...totals))];

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      empty={rings.every(({ total }) => total === null)}
      summaryText={
        largest?.total
          ? fillTemplate(largestLabel, { name: largest.name, value: number.format(largest.total) })
          : undefined
      }
      table={{
        head: [indexLabel, ...series.map(({ label }) => label)],
        rows: data.map((each, row) => ({
          header: labelOf(each, index),
          cells: all.map((list) => textOf(list[row] ?? null)),
        })),
      }}
      handle={{
        label: props.label,
        rows: data.map((each) => labelOf(each, index)),
        values: all,
        visible: data.map((_, row) => row),
        series: series.map(({ key, label, color }, s) => ({
          ...seriesStyle(s, color),
          key,
          label,
          index: s,
          hidden: false,
          dimmed: false,
          muted: false,
          axis: "start",
          swatch: "cell",
        })),
        // A row that was merged is part of the last ring.
        show: (row) => {
          const at = rings.findIndex((ring) => ring.row === row);
          setShown(at < 0 ? rings.length - 1 : at);
        },
        hide: () => setShown(null),
      }}
    >
      <div
        data-slot={`${slot}-body`}
        className={cn(
          "relative flex min-w-0 flex-col items-center justify-center gap-x-(--glowyx-radial-bar-chart-gap,--spacing(6)) gap-y-3",
          // As soon as a legend fits beside the rings.
          !classes &&
            (width <= 192 ? "@sm:flex-row" : width <= 256 ? "@md:flex-row" : "@xl:flex-row"),
        )}
      >
        <div
          data-slot={`${slot}-plot`}
          className="relative max-w-full shrink-0"
          style={{ width: rem(width) }}
        >
          <svg
            ref={svgRef}
            data-slot={`${slot}-svg`}
            aria-hidden="true"
            viewBox={`${-left} ${-radius} ${width} ${radius * 2}`}
            className="block h-auto w-full"
          >
            <PatternDefs id={id} colors={palette} />
            {box.rings.map((ring, i) => {
              const { row, id: ringId, total } = rings[i] as Ring;
              const { track, whole, parts, chevron } = ringArcs({
                ring,
                values: motion.values.map((list) => list[i] ?? null),
                max,
                sweep,
                round: corner === "round",
                reveal: motion.reveal,
              });
              const clip = `${id}-${i}`;
              const dimmed = front >= 0 && front !== i;
              return (
                // biome-ignore lint/a11y/noStaticElementInteractions: a shortcut for a pointer; the names are the buttons
                <g
                  key={row}
                  data-slot={`${slot}-ring`}
                  data-dimmed={dimmed ? "" : undefined}
                  className={cn(
                    "transition-opacity duration-150 data-dimmed:opacity-35 motion-reduce:transition-none",
                    canPick && "cursor-(--glowyx-cursor-action,pointer)",
                  )}
                  onClick={canPick ? () => pick(ringId) : undefined}
                >
                  <path
                    data-slot={`${slot}-track`}
                    data-missing={total === null ? "" : undefined}
                    d={track}
                    className={
                      total === null
                        ? "fill-transparent stroke-muted-foreground/60 [stroke-dasharray:3_3] forced-colors:stroke-[GrayText]"
                        : "fill-muted forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
                    }
                  />
                  {whole ? (
                    <>
                      {/* A short value is less round than the end of its track, and would stand out over it. */}
                      <clipPath id={`${clip}-track`}>
                        <path d={track} />
                      </clipPath>
                      <clipPath id={`${clip}-whole`}>
                        <path d={whole} />
                      </clipPath>
                      <g clipPath={`url(#${clip}-track)`}>
                        <g clipPath={`url(#${clip}-whole)`}>
                          {parts.map((d, s) => {
                            const at = byRow ? i : s;
                            const mark = patternMark({
                              id,
                              index: at,
                              color: palette[at] as string,
                              patterns: false,
                            });
                            return d ? (
                              <path
                                key={keys[s]}
                                data-slot={`${slot}-bar`}
                                d={parts.length > 1 ? d : whole}
                                className={mark.className}
                                style={mark.style}
                              />
                            ) : null;
                          })}
                        </g>
                        {parts.length > 1 ? (
                          // Without colours a part may be hollow, and then nothing says where the value ends.
                          <path
                            data-slot={`${slot}-edge`}
                            d={whole}
                            className="fill-none forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:1.5]"
                          />
                        ) : null}
                      </g>
                    </>
                  ) : null}
                  {chevron ? (
                    <path
                      data-slot={`${slot}-more`}
                      d={chevron}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="fill-none stroke-card forced-colors:stroke-[Highlight]"
                    />
                  ) : null}
                </g>
              );
            })}
          </svg>
          {center ? (
            <div
              data-slot={`${slot}-center`}
              className="pointer-events-none absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
              style={{
                left: `${round((left / width) * 100)}%`,
                maxWidth: `${round(((hole * 1.8) / width) * 100)}%`,
              }}
            >
              <bdi
                data-slot={`${slot}-center-value`}
                className={cn("font-semibold text-foreground tabular-nums", valueTexts[size])}
              >
                {center.value}
              </bdi>
              {center.label ? (
                <span data-slot={`${slot}-center-label`} className="text-muted-foreground">
                  {center.label}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
        {classes ? (
          <div data-slot={`${slot}-labels`} aria-hidden={canPick ? undefined : true}>
            {rings.map((ring, i) => (
              <Fragment key={ring.row}>
                {nameOf(
                  ring,
                  cn("absolute hidden -translate-y-1/2 truncate text-right", classes.beside),
                  box.rings[i]?.middle ?? 0,
                )}
              </Fragment>
            ))}
          </div>
        ) : null}
        {byRow ? (
          <ChartLegend
            // The table for screen readers says the same. Buttons have to be reached.
            aria-hidden={canPick ? undefined : true}
            series={rings.map(({ row, name }, i) => ({
              key: String(row),
              label: name,
              color: palette[i],
            }))}
            values={Object.fromEntries(rings.map((ring) => [String(ring.row), written(ring)]))}
            label={indexLabel}
            valueLabel={series[0]?.label}
            swatch="bar"
            mode={canPick ? "select" : "static"}
            value={pickedAt < 0 ? null : String(rings[pickedAt]?.row)}
            onValueChange={(key) =>
              setPicked(rings.find(({ row }) => String(row) === key)?.id ?? null)
            }
            className={cn(plainSwatches, classes?.below)}
          />
        ) : (
          <div
            data-slot={`${slot}-legend`}
            aria-hidden={canPick ? undefined : true}
            className={cn(
              "flex min-w-0 flex-col gap-3",
              classes && series.length < 2 && classes.below,
            )}
          >
            {/* The rings have the same colours, so their names stand in the order of the rings, from the outside in. */}
            <ol
              data-slot={`${slot}-list`}
              className={cn("flex list-none flex-col gap-1", classes?.below)}
            >
              {rings.map((ring) => (
                <li key={ring.row} data-slot={`${slot}-item`}>
                  {nameOf(ring, "wrap-anywhere text-start")}
                </li>
              ))}
            </ol>
            {series.length > 1 ? (
              <ChartLegend series={series} swatch="bar" className={plainSwatches} />
            ) : null}
          </div>
        )}
      </div>
    </ChartFigure>
  );
});

/** A few values as concentric arcs, each on a track of its own. */
export const RadialBarChart = Chart as unknown as <T extends object>(
  props: RadialBarChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
