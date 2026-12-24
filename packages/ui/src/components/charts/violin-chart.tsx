"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactElement, type RefAttributes } from "react";
import { shownSeries, useChartActive, useChartFrame } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { density, percentile } from "../../lib/chart-stats.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  colorOf,
  type LabelKey,
  labelOf,
  type NumericKey,
  type Point,
  round,
} from "../../lib/chart-utils.js";
import {
  describeGroup,
  type GroupFacts,
  groupFacts,
  levelAt,
  measuredFormat,
  shapeOf,
  sharedBandwidth,
  tellGroups,
  type ValueGroup,
  valueGroups,
} from "../../lib/density-chart-groups.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";

export interface ViolinChartSplit<K extends string = string> {
  /** The field that tells the two halves apart. */
  key: K;
  /** Its two values with their names and colours: the left half, or the upper one, comes first. */
  series: readonly [ChartSeries, ChartSeries];
}

export interface ViolinChartOwnProps<T extends object = object>
  extends Omit<ChartBaseProps<T>, "idKey"> {
  /** One row for each measured value, in any order. */
  data: readonly T[];
  /** The field that says which group a row belongs to. Groups come in the order in which they first appear. */
  index: LabelKey<T>;
  /** The field with the values. */
  valueKey: NumericKey<T>;
  /** Two groups in one violin, half and half. */
  split?: ViolinChartSplit<LabelKey<T>> | undefined;
  /** What stands in a violin: its middle half with the median, lines at the quartiles, each value, or nothing. Default "box". */
  inner?: "box" | "quartiles" | "points" | "none" | undefined;
  /** "horizontal" has the groups below each other, with room for long names. Default "vertical". */
  orientation?: "vertical" | "horizontal" | undefined;
  /** The width of smoothing in the unit of the values. All violins share one. Default "auto". */
  bandwidth?: number | "auto" | undefined;
  /** Limits that no value can pass, such as 0 for a time. Without them a violin ends at its lowest and highest value. */
  min?: number | undefined;
  max?: number | undefined;
  /** All equally wide, all of the same area, or an area that follows the number of values. Default "width". */
  normalize?: "width" | "area" | "count" | undefined;
  /** One half only, with each value on the other side. Not with `split`. Default false. */
  half?: boolean | undefined;
  /** The colour of violins that aren't split. Any CSS colour. Default the first of the charts. */
  color?: string | undefined;
  /** What the values are, in the hidden table and the legend. Default the field's name. */
  valueLabel?: string | undefined;
  /** The name of the middle half of the values, from the lower to the upper quartile. Default "Middle half". */
  middleLabel?: string | undefined;
  /** The sentence of the summary when the area follows the number of values. */
  countNote?: string | undefined;
  /** The sentence about a group in the summary. Default how many values it has, its median and its middle half. */
  groupText?: ((facts: GroupFacts) => string) | undefined;
}

export type ViolinChartProps<T extends object = object> = ViolinChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<ViolinChartOwnProps<object>, "index" | "valueKey" | "split"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    valueKey: string;
    split?: ViolinChartSplit | undefined;
  };

/** The height of a group in rem, in a horizontal chart: above 3, so that there is room for its points. */
const rowHeights = { sm: 3, md: 4, lg: 5.5 } as const;
/** How far a violin goes to each side, in percent of its band. */
const REACH = 42;
/** Of more values in a group, so many dots, picked evenly: more can't be told apart. */
const MOST_DOTS = 1000;

interface Violin {
  group: ValueGroup;
  shape: "ticks" | "line" | "curve";
  /** Values with how far the shape goes to a side, from 0 to 1. */
  outline: readonly Point[];
  q1: number;
  median: number;
  q3: number;
}

/** Scatters evenly from 0 to 1 and the same way at every visit: the parts of the golden section. */
const scatter = (i: number) => (i * 0.618034) % 1;

const inkLine = "fill-none stroke-foreground/70 [vector-effect:non-scaling-stroke]";

interface MarksProps {
  /** For each series a violin for each group, or null without a value. */
  violins: readonly (readonly (Violin | null)[])[];
  inner: "box" | "quartiles" | "points" | "none";
  split: boolean;
  half: boolean;
}

/** One group: a box as wide as its band, by whose own width what has no room goes. */
function Group({
  row,
  violins,
  inner,
  split,
  half,
  strong = false,
}: MarksProps & {
  row: number;
  /** The edges alone and thicker, for the group one is on. */
  strong?: boolean | undefined;
}) {
  const frame = useChartFrame("ViolinChart");
  const { slot, y } = frame;
  const upright = frame.orientation === "vertical";
  const { from, to } = frame.extent(row);
  const pair = (across: number, along: number) =>
    upright ? `${round(across)} ${round(along)}` : `${round(along)} ${round(across)}`;
  /** A place across the band for a span, which a horizontal chart turns. */
  const box = (across: string, start: number, end: number) => {
    const [first, last] = [Math.min(start, end), Math.max(start, end)];
    return upright
      ? { left: across, top: `${round(first)}%`, height: `${round(last - first)}%` }
      : { top: across, left: `${round(first)}%`, width: `${round(last - first)}%` };
  };

  return (
    <div
      data-slot={`${slot}-group`}
      aria-hidden="true"
      className={cn("@container absolute", upright ? "inset-y-0" : "inset-x-0")}
      style={
        upright
          ? { left: `${round(from)}%`, width: `${round(to - from)}%` }
          : { top: `${round(from)}%`, height: `${round(to - from)}%` }
      }
    >
      {shownSeries(frame, undefined, "ViolinChart").map(({ key, index: s, color, dimmed }) => {
        const violin = violins[s]?.[row];
        if (!violin) return null;
        const { group, shape, outline, q1, median, q3 } = violin;
        const { values } = group;
        // Which sides the shape is on: before the middle line, after it, or both. Half a violin leaves the box some room.
        const sides = split ? [s === 0 ? -1 : 1] : half ? [upright ? 1 : -1] : [-1, 1];
        const middle = half && !split && shape !== "ticks" ? 50 + 8 * (sides[0] as number) : 50;
        const reach = half && !split ? REACH - 6 : REACH;
        const edge = (side: number, width: number) => middle + side * width * reach;
        const line = (level: number, width: number) => {
          const [start, end] =
            split || (half && shape !== "ticks")
              ? [middle, edge(sides[0] as number, width)]
              : [edge(-1, width), edge(1, width)];
          return `M${pair(start, y(level))}L${pair(end, y(level))}`;
        };
        const way = (side: number) =>
          outline.map(({ x, y: width }) => pair(edge(side, width), y(x)));
        const path =
          shape === "curve"
            ? `M${way(sides[0] as number).join("L")}L${(
                sides.length > 1
                  ? way(1).reverse()
                  : [...outline].reverse().map(({ x }) => pair(middle, y(x)))
              ).join("L")}Z`
            : shape === "line"
              ? line(median, 1)
              : "";
        const own = { "data-series": key, style: colorOf(color) };
        const stroke = "[vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]";

        if (strong) {
          return path ? (
            <svg
              key={key}
              data-slot={`${slot}-active`}
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              <path
                data-slot={`${slot}-active-edge`}
                {...own}
                d={path}
                strokeWidth={2.5}
                strokeLinejoin="round"
                className={cn("fill-none stroke-(--chart-color)", stroke)}
              />
            </svg>
          ) : null;
        }

        const dotted = shape === "ticks" || inner === "points" || (half && !split);
        const step = Math.ceil(values.length / MOST_DOTS);
        const dots = !dotted
          ? ""
          : values
              .filter((_, i) => i % step === 0)
              .map((value, i) => {
                const part = scatter(i);
                const across =
                  shape === "ticks"
                    ? middle + (split ? (sides[0] as number) * (4 + 8 * part) : 16 * part - 8)
                    : half && !split
                      ? 50 - (sides[0] as number) * (10 + (REACH - 10) * part)
                      : sides.length > 1
                        ? edge(1, (2 * part - 1) * 0.85 * levelAt(outline, value))
                        : edge(sides[0] as number, (0.08 + 0.77 * part) * levelAt(outline, value));
                return `M${pair(across, y(value))}h.001`;
              })
              .join("");
        const boxed = inner === "box" && shape === "curve";
        // Beside the middle line, where two halves share it.
        const at = split ? `calc(50% + ${6 * (sides[0] as number)}px)` : "50%";
        const thin = "absolute [print-color-adjust:exact]";
        return (
          <div
            key={key}
            data-slot={`${slot}-violin`}
            data-series={key}
            className={cn(
              "absolute inset-0 transition-opacity duration-150 motion-reduce:transition-none",
              dimmed && "opacity-20",
            )}
            style={colorOf(color)}
          >
            <svg
              data-slot={`${slot}-drawing`}
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              {path ? (
                <path
                  data-slot={`${slot}-shape`}
                  d={path}
                  strokeWidth={shape === "line" ? 2 : 1.5}
                  strokeLinejoin="round"
                  className={cn(
                    "fill-(--chart-color) stroke-(--chart-color)",
                    // The first half is full and the second light: without colours they still differ.
                    split && s === 0
                      ? "[fill-opacity:0.75] forced-colors:fill-[CanvasText] forced-colors:[fill-opacity:0.35]"
                      : "[fill-opacity:0.22] forced-colors:fill-none",
                    stroke,
                  )}
                />
              ) : null}
              {dots ? (
                <path
                  data-slot={`${slot}-points`}
                  d={dots}
                  strokeWidth={4}
                  strokeLinecap="round"
                  className={cn(
                    "fill-none stroke-(--chart-color) [stroke-opacity:0.55]",
                    stroke,
                    // Narrower groups have no room for dots beside each other. A few values have nothing else.
                    upright && shape !== "ticks" && "@max-[3rem]:hidden",
                  )}
                />
              ) : null}
              {inner === "quartiles" && shape === "curve"
                ? [q1, median, q3].map((level, i) => (
                    <path
                      // biome-ignore lint/suspicious/noArrayIndexKey: three lines, always the same
                      key={i}
                      data-slot={`${slot}-quartile`}
                      d={line(level, levelAt(outline, level))}
                      strokeWidth={i === 1 ? 2 : 1.25}
                      strokeDasharray={i === 1 ? undefined : "3 3"}
                      className={cn(inkLine, "forced-colors:stroke-[CanvasText]")}
                    />
                  ))
                : null}
              {shape === "ticks" ? (
                <path
                  data-slot={`${slot}-median`}
                  d={line(median, 0.5)}
                  strokeWidth={2}
                  className={cn(inkLine, "forced-colors:stroke-[CanvasText]")}
                />
              ) : null}
              {boxed && upright ? (
                <path
                  data-slot={`${slot}-median-narrow`}
                  d={line(median, levelAt(outline, median))}
                  strokeWidth={2}
                  className={cn(inkLine, "forced-colors:stroke-[CanvasText] @min-[1.5rem]:hidden")}
                />
              ) : null}
            </svg>
            {boxed ? (
              <span
                data-slot={`${slot}-box`}
                className={cn(
                  thin,
                  "rounded-full bg-foreground/75 forced-colors:bg-[CanvasText]",
                  upright
                    ? "w-1.5 -translate-x-1/2 @max-[1.5rem]:hidden"
                    : "h-1.5 -translate-y-1/2",
                )}
                style={box(at, y(q1), y(q3))}
              />
            ) : null}
            {boxed ? (
              <span
                data-slot={`${slot}-median`}
                className={cn(
                  thin,
                  "size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-foreground bg-card forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
                  upright && "@max-[1.5rem]:hidden",
                )}
                style={
                  upright
                    ? { left: at, top: `${round(y(median))}%` }
                    : { top: at, left: `${round(y(median))}%` }
                }
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function Violins(props: MarksProps) {
  const { visible, plotRef, animate, orientation } = useChartFrame("ViolinChart");
  // For the entrance. Shapes of many points have no values that could glide.
  const { reveal } = useChartMotion([], { ref: plotRef, series: [], keys: [], animate });
  const hidden = `${round((1 - reveal) * 100)}%`;
  const slot = "violin-chart-violins";
  return (
    <div
      data-slot={slot}
      className="absolute inset-0"
      style={
        reveal < 1
          ? {
              clipPath:
                orientation === "vertical"
                  ? `inset(-1rem ${hidden} -1rem -1rem)`
                  : `inset(-1rem -1rem ${hidden} -1rem)`,
            }
          : undefined
      }
    >
      {visible.map((row) => (
        <Group key={row} row={row} {...props} />
      ))}
    </div>
  );
}

/** The violin one is on, a little stronger. Apart, so that a moving pointer draws no other. */
function Active(props: MarksProps) {
  const { row } = useChartActive("ViolinChart");
  return row === null ? null : <Group row={row} {...props} strong />;
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function ViolinChart(
  {
    data,
    index,
    valueKey,
    split,
    inner = "box",
    orientation = "vertical",
    bandwidth = "auto",
    min,
    max,
    normalize = "width",
    half = false,
    color,
    valueLabel = valueKey,
    middleLabel = "Middle half",
    countNote = "The size of each violin follows how many values it has.",
    groupText = describeGroup,
    size = "md",
    format,
    locale: givenLocale,
    text,
    noValueLabel = "No data",
    indexLabel,
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const limits = {
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
  };
  const names = valueGroups(data, valueKey, index).map(({ name }) => name);
  const series = split?.series ?? [{ key: valueKey, label: valueLabel, color }];
  const groups = series.map(({ key }) =>
    valueGroups(
      split ? data.filter((row) => labelOf(row, split.key) === key) : data,
      valueKey,
      index,
      { ...limits, names },
    ),
  );
  const width =
    bandwidth === "auto" || !(bandwidth > 0) ? sharedBandwidth(groups.flat()) : bandwidth;
  const known: number[] = [];
  const drawn = groups.map((list) =>
    list.map((group): Violin | null => {
      const { values } = group;
      if (values.length === 0) return null;
      const [first, last] = [values[0] as number, values[values.length - 1] as number];
      known.push(first, last);
      const at = (percent: number) => percentile(values, percent) as number;
      const shape = shapeOf(group);
      const outline =
        shape === "curve"
          ? density(values, {
              ...limits,
              bandwidth: width,
              points: 96,
              // On beyond what was measured it would show values that nobody has seen, unless a limit says where they end.
              from: min === undefined ? first : undefined,
              to: max === undefined ? last : undefined,
            })
          : [];
      if (outline[0]) known.push(outline[0].x, outline.at(-1)?.x as number);
      const part = normalize === "count" ? values.length : 1;
      return {
        group,
        shape,
        outline: outline.map(({ x, y }) => ({ x, y: y * part })),
        q1: at(25),
        median: at(50),
        q3: at(75),
      };
    }),
  );
  const peakOf = (violin: Violin | null) =>
    Math.max(0, ...(violin?.outline.map(({ y }) => y) ?? []));
  const highest = Math.max(0, ...drawn.flat().map(peakOf));
  const violins = drawn.map((list) =>
    list.map((violin) => {
      const peak = (normalize === "width" ? peakOf(violin) : highest) || 1;
      return (
        violin && { ...violin, outline: violin.outline.map(({ x, y }) => ({ x, y: y / peak })) }
      );
    }),
  );

  const numbers = measuredFormat(
    groups.flat().flatMap(({ values }) => values),
    locale,
    format,
  );
  const digits = numbers.resolvedOptions().maximumFractionDigits;
  const write = (value: number) => numbers.format(value);
  const factsAt = (s: number, row: number) =>
    groupFacts(
      split ? `${names[row]}, ${series[s]?.label}` : (names[row] ?? ""),
      groups[s]?.[row] as ValueGroup,
      write,
      locale,
    );
  const words = {
    values: text?.values ?? "Values",
    lowest: text?.lowest ?? "Lowest",
    median: text?.median ?? "Median",
    highest: text?.highest ?? "Highest",
  };
  const middleOf = ({ low, high }: GroupFacts) =>
    fillTemplate(text?.between ?? "{from} to {to}", { from: low, to: high });
  const marks: MarksProps = { violins, inner, split: split !== undefined, half };

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="violin-chart"
      // The tooltip's lines are longer than one number: in a narrow chart they may have its whole width, and break
      // between words.
      className={cn(
        "**:data-[slot=chart-tooltip]:max-w-[min(100%,20rem)]!",
        "**:data-[slot=chart-tooltip-label]:min-w-min! **:data-[slot=chart-tooltip-name]:min-w-min! **:data-[slot=chart-tooltip-label]:[overflow-wrap:break-word]!",
        "**:data-[slot=chart-tooltip-value]:shrink!",
        className,
      )}
      data={names.map((name) => ({ name }))}
      index="name"
      series={series as never}
      values={violins.map((list) => list.map((violin) => violin?.median ?? null))}
      reach={known}
      baseline="data"
      // Where a violin runs up to a limit the axis ends there: 100%, and not the round number after it.
      min={min !== undefined && known.includes(min) ? min : undefined}
      max={max !== undefined && known.includes(max) ? max : undefined}
      mode="band"
      orientation={orientation}
      rowHeight={rowHeights[size]}
      swatch="bar"
      activeDots={false}
      size={size}
      format={digits === undefined ? format : { ...format, maximumFractionDigits: digits }}
      locale={givenLocale}
      text={text}
      noValueLabel={noValueLabel}
      details={(row, shown) =>
        shown.flatMap((s) => {
          const facts = factsAt(s, row);
          const label = series[s]?.label ?? "";
          const line = (key: string, label: string, words = noValueLabel) => ({
            key: `${key} ${s}`,
            label,
            value: null,
            text: words,
          });
          // The first line of a half has its name and colour, and the second goes with it.
          const first = split
            ? {
                ...line("median", label, facts ? `${words.median} ${facts.median}` : undefined),
                series: s,
              }
            : line("median", words.median, facts?.median);
          if (!facts) return first;
          const lines = [first, line("middle", middleLabel, middleOf(facts))];
          return split
            ? lines
            : [
                ...lines,
                line("lowest", words.lowest, facts.min),
                line("highest", words.highest, facts.max),
                line("values", words.values, facts.countText),
              ];
        })
      }
      summaryText={(shown) =>
        tellGroups(
          names.flatMap((_, row) => shown.map((s) => factsAt(s, row))),
          groupText,
          text?.more,
        )
      }
      summaryNote={normalize === "count" ? countNote : undefined}
      table={{
        head: [
          indexLabel ?? index,
          words.values,
          words.lowest,
          words.median,
          middleLabel,
          words.highest,
        ],
        rows: names.flatMap((name, row) =>
          series.map(({ label }, s) => {
            const facts = factsAt(s, row);
            return {
              header: split ? `${name}, ${label}` : name,
              cells: facts
                ? [facts.countText, facts.min, facts.median, middleOf(facts), facts.max]
                : ["0", noValueLabel, noValueLabel, noValueLabel, noValueLabel],
            };
          }),
        ),
      }}
    >
      <ChartPlot>
        <Violins {...marks} />
        <Active {...marks} />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** The whole shape of each group's values, with its median and its middle half. */
export const ViolinChart = Chart as unknown as <T extends object>(
  props: ViolinChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
