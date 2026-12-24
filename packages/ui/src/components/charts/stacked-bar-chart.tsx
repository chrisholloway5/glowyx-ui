"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useContext,
  useEffect,
} from "react";
import {
  ChartContext,
  type ChartFrameView,
  type ChartGivenDetail,
  ChartGroupContext,
  ChartPanelContext,
  type ChartSeriesView,
  useChartActive,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { seriesStyle, shadeOf, toneStyle } from "../../lib/chart-marks.js";
import { type StackSpan, stackValues } from "../../lib/chart-shapes.js";
import {
  type ChartSeries,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
  shares,
} from "../../lib/chart-utils.js";
import { ChartValueAxis } from "./chart-axis.js";
import { ChartBarLabel, ChartBars, type ChartBarsProps } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";

/** One part: the number field it reads, its name, and an optional colour. */
export interface StackedBarChartSeries<K extends string = string> extends ChartSeries<K> {
  /** The name of the bar it is a part of. Parts with different ones make bars that stand beside each other. */
  stack?: string | undefined;
}

export interface StackedBarChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row for each bar, or each group of bars. The chart never sorts them. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T>;
  /** The parts. The first lies at the start of the bar. */
  series: readonly StackedBarChartSeries<NumericKey<T>>[];
  /**
   * On one another from zero, those below zero downwards; as shares of 100%; or as shares to both sides of a middle, for
   * answers on a scale. A share has nothing below zero: such a value counts as 0. Default "stacked".
   */
  layout?: "stacked" | "percent" | "diverging" | undefined;
  /** Default "vertical". "horizontal" for long names. */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * In the diverging layout the key of the answer in the middle, half of which lies on either side. Those before it go to
   * the left or down, and those after it the other way. Without one, the first half of the parts does and the second.
   */
  neutral?: NumericKey<T> | undefined;
  /** The parts as given, or the one with the largest sum first. Not for "diverging". Default "given". */
  order?: "given" | "largest-first" | undefined;
  /**
   * Writes the parts into the bars where they fit, the sum at the end of each bar, or both. Shares have no sum to write.
   * Default "none".
   */
  labels?: "none" | "parts" | "total" | "both" | undefined;
  /** Adds the sum to tooltip, slider and table. Default true for the stacked layout. */
  total?: boolean | undefined;
  /** The pattern of each part, or its full colour. Default "pattern", and "solid" for "diverging". */
  fill?: "pattern" | "solid" | undefined;
  /** At most 3rem wide, 0.5rem, or the whole band. Default "auto". */
  barSize?: ChartBarsProps["barSize"] | undefined;
  /** The key of the part that stands out while the others fade. */
  highlight?: NumericKey<T> | null | undefined;
  /** Of more parts in one bar, the smallest become one grey part at the end. Not for "diverging". Default 8. */
  maxSeries?: number | undefined;
  /** The name of that part. Default "Other". */
  otherLabel?: string | undefined;
}

export type StackedBarChartProps<T extends object = object> = StackedBarChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<
  StackedBarChartOwnProps<object>,
  "index" | "series" | "idKey" | "neutral" | "highlight"
> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly StackedBarChartSeries[];
    neutral?: string | undefined;
    highlight?: string | null | undefined;
    idKey?: never | undefined;
  };

const slot = "stacked-bar-chart";
const shareFormat = { style: "percent" } as const;
/** About how long the value axis is in pixels, for what has to be seen however small it is. */
const nominal = { sm: 90, md: 180, lg: 300 } as const;
/** Bars and samples in their full colour. Forced colours leave the patterns, or all parts would look the same. */
const solid =
  "not-forced-colors:**:data-[slot=stacked-bar-chart-bar]:border-0! not-forced-colors:**:data-[slot=stacked-bar-chart-bar]:bg-none! not-forced-colors:**:data-[slot=stacked-bar-chart-bar]:bg-(--chart-color)! not-forced-colors:**:data-[slot=chart-swatch]:border-0! not-forced-colors:**:data-[slot=chart-swatch]:bg-none! not-forced-colors:**:data-[slot=chart-swatch]:bg-(--chart-color)!";
/** The share of a row's band that its bars stand in, when there are several. */
const GROUP = 0.84;

const sumOf = (values: readonly (number | null)[]) =>
  values.reduce<number>((sum, value) => sum + (value ?? 0), 0);

/** Where the bar of a stack stands in the band of its row. */
function placeOf(frame: ChartFrameView, row: number, stack: number, count: number) {
  const { from, to } = frame.extent(row);
  if (count === 1) return { from, to };
  const width = ((to - from) * GROUP) / count;
  const start = (from + to) / 2 + (stack - count / 2) * width;
  return { from: start, to: start + width };
}

/**
 * The spans of one bar with every part at least `least` long. What that takes comes from the longest part on the same
 * side, so that the end of the bar stays where its sum is.
 */
function seen(spans: readonly (StackSpan | null)[], least: number): (StackSpan | null)[] {
  const next = [...spans];
  for (const sign of [1, -1]) {
    // From the middle outwards, as they were given.
    const own = spans.flatMap((span, i) =>
      span && Math.sign(span.to - span.from) === sign
        ? [{ i, length: Math.abs(span.to - span.from) }]
        : [],
    );
    const longest = own.reduce((a, b) => (b.length > a.length ? b : a), { i: -1, length: 0 });
    const missing = own.reduce((sum, { length }) => sum + Math.max(0, least - length), 0);
    if (missing === 0 || longest.length - missing < least) continue;
    let at = (spans[own[0]?.i ?? -1] as StackSpan).from;
    for (const { i, length } of own) {
      const from = at;
      at += sign * (i === longest.i ? length - missing : Math.max(length, least));
      next[i] = { from, to: at };
    }
  }
  return next;
}

interface Stack {
  name: string;
  /** Its parts from the middle or from zero outwards, as places in the chart's series. */
  parts: readonly number[];
}

/** The bars, their sums, and what shows where the reader is. */
function Bars({
  stacks,
  barSize,
  partText,
  totals,
}: {
  stacks: readonly Stack[];
  barSize: ChartBarsProps["barSize"];
  /** What stands in a part, whose neighbours are `shown`. Without it nothing does. */
  partText: ((series: number, row: number, shown: readonly number[]) => string) | undefined;
  /** Whether the sum stands at a bar's end. */
  totals: boolean;
}) {
  const frame = useChartFrame("StackedBarChart");
  const { visible, series, orientation, size, addPlotHandlers, plotRef } = frame;
  const upright = orientation === "vertical";
  const count = stacks.length;
  // A part that has a value is seen: 3 pixels, of which the seam to the next one takes a third.
  const unit = Math.abs(frame.y(1) - frame.y(0));
  const least = unit > 0 ? 300 / (upright ? nominal[size] : 480) / unit : 0;

  // The part under a pointer has an edge. The mark is set on the element itself, so that nothing renders for it.
  useEffect(() => {
    let marked: HTMLElement | undefined;
    const mark = (next: HTMLElement | undefined) => {
      if (next === marked) return;
      marked?.removeAttribute("data-pointed");
      next?.setAttribute("data-pointed", "");
      marked = next;
    };
    const clear = () => mark(undefined);
    const off = addPlotHandlers({
      pointermove: ({ clientX, clientY }) => {
        const parts = plotRef.current?.querySelectorAll<HTMLElement>(`[data-slot="${slot}-bar"]`);
        mark(
          Array.from(parts ?? []).find((part) => {
            const { left, right, top, bottom } = part.getBoundingClientRect();
            return clientX >= left && clientX < right && clientY >= top && clientY < bottom;
          }),
        );
      },
      pointerleave: clear,
      pointercancel: clear,
    });
    return () => {
      off();
      clear();
    };
  }, [addPlotHandlers, plotRef]);

  const bars = stacks.map(({ name, parts }, stack) => {
    const shown = parts.filter((s) => !series[s]?.hidden);
    const byRow = new Map(
      visible.map((row) => [
        row,
        seen(
          shown.map((s) => frame.spanAt(s, row)),
          least,
        ),
      ]),
    );
    const extent = (row: number) => placeOf(frame, row, stack, count);
    return (
      <ChartContext.Provider key={name} value={count === 1 ? frame : { ...frame, extent }}>
        <ChartBars
          layout="stacked"
          keys={shown.map((s) => (series[s] as ChartSeriesView).key)}
          spans={shown.map((_, i) => frame.rows.map((_, row) => byRow.get(row)?.[i] ?? null))}
          barSize={barSize}
          labels={partText ? "inside" : "none"}
          labelText={partText && ((s, row) => partText(s, row, shown))}
        />
        {totals
          ? visible.map((row) => {
              const values = shown.flatMap((s) => frame.values[s]?.[row] ?? []);
              if (values.length === 0) return null;
              const sum = sumOf(values);
              const ends = shown.map((s) => frame.spanAt(s, row)?.to ?? 0);
              const { from, to } = extent(row);
              return (
                <ChartBarLabel
                  key={row}
                  at={`${round((from + to) / 2)}%`}
                  from={frame.y(0)}
                  // At the end of the parts that the sum is on the side of.
                  to={frame.y(sum < 0 ? Math.min(0, ...ends) : Math.max(0, ...ends))}
                  text={frame.formatValue(sum)}
                  room={`${round(to - from)}cqi`}
                />
              );
            })
          : null}
      </ChartContext.Provider>
    );
  });
  return <>{bars}</>;
}

/** In a chart with several bars in a row: the place of the bar that is meant, and of the picked one. */
function BarPlace() {
  const { marks, picked, orientation } = useChartFrame("StackedBarChart");
  const { mark } = useChartActive("StackedBarChart");
  const chosen = marks?.find(({ id }) => id === picked);
  const places = [chosen, mark].map((at, i) => {
    if (!at || (i === 1 && at.id === chosen?.id)) return null;
    const upright = orientation === "vertical";
    const [middle, length] = upright ? [at.x, at.width ?? 0] : [at.y, at.height ?? 0];
    return (
      <span
        key={i === 0 ? "picked" : "active"}
        data-slot={`${slot}-${i === 0 ? "picked" : "active"}`}
        aria-hidden="true"
        className={cn(
          "absolute [print-color-adjust:exact] forced-colors:border-[CanvasText]",
          upright ? "inset-y-0 border-x" : "inset-x-0 border-y",
          i === 0
            ? "border-foreground/60 bg-foreground/6"
            : "border-foreground/20 bg-foreground/2 print:hidden",
        )}
        style={
          upright
            ? { left: `${round(middle - length / 2)}%`, width: `${round(length)}%` }
            : { top: `${round(middle - length / 2)}%`, height: `${round(length)}%` }
        }
      />
    );
  });
  return <>{places}</>;
}

/**
 * The numbers below a lying diverging chart, counted from the middle to both sides, so that zero always has its number.
 * It stands beside the plot, which cuts what lies below it while a part of the rows shows.
 */
function MiddleAxis() {
  const frame = useChartFrame("StackedBarChart");
  const zero = frame.y(0);
  const sides = [zero, 100 - zero].map((width, side) => {
    if (width < 1) return null;
    // An axis fits its labels from the last one back, so each side ends at zero, and the right one is turned round.
    const ticks = frame.ticks.flatMap((tick) => {
      const place = ((side ? 100 - tick.place : tick.place) / width) * 100;
      return place < 100 + 1e-6 ? [{ ...tick, place }] : [];
    });
    return (
      <div
        key={side ? "after" : "before"}
        data-slot={`${slot}-axis-side`}
        className={cn(
          "absolute inset-y-0",
          side === 1 &&
            "-scale-x-100 **:data-label:-scale-x-100 **:data-label:last:[transform:translateX(-50%)]",
          // One zero is enough.
          !side && zero < 99 && "**:data-label:last:invisible",
        )}
        style={{ [side ? "right" : "left"]: 0, width: `${round(width)}%` }}
      >
        <ChartContext.Provider
          value={{ ...frame, slot: `${slot}-side`, ticks: side ? ticks.reverse() : ticks }}
        >
          <ChartValueAxis />
        </ChartContext.Provider>
      </div>
    );
  });
  return (
    <div
      data-slot={`${slot}-axes`}
      aria-hidden="true"
      className="pointer-events-none relative mt-2 min-h-0 [grid-area:plot]"
    >
      {sides}
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function StackedBarChart(
  {
    data,
    index,
    series: given,
    layout = "stacked",
    orientation = "vertical",
    neutral,
    order = "given",
    labels = "none",
    total = layout === "stacked",
    fill = layout === "diverging" ? "solid" : "pattern",
    barSize = "auto",
    highlight,
    maxSeries = 8,
    otherLabel = "Other",
    size = "md",
    format,
    locale,
    axisFormat,
    valueAxis,
    annotations,
    tooltip = true,
    hiddenSeries,
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const resolved = useFormatLocale(locale);
  // Held here and not in the frame, because the room for the sums goes by the parts that show.
  const panel = useContext(ChartPanelContext);
  const group = useContext(ChartGroupContext);
  const [hidden, setHidden] = useOwnState(
    hiddenSeries ??
      panel?.hiddenSeries ??
      (props.group === false ? undefined : group?.hiddenSeries),
    defaultHiddenSeries,
    onHiddenSeriesChange,
  );
  const upright = orientation === "vertical";
  const diverging = layout === "diverging";
  const inParts = layout !== "stacked";
  const ownAxis = diverging && !upright && !valueAxis?.hidden;

  // A part keeps the colour of its place in `series`, wherever it lies.
  let parts = given.map((item, i) => {
    const values = data.map((row) => readValue(row, item.key));
    return { ...item, color: seriesStyle(i, item.color).color, values, sum: sumOf(values) };
  });
  const names = [...new Set(parts.map(({ stack = "" }) => stack))];
  const several = names.length > 1;
  const most = Math.max(2, maxSeries);
  if (!diverging && !several && parts.length > most) {
    const bySize = [...parts].sort((a, b) => Math.abs(b.sum) - Math.abs(a.sum));
    const kept = new Set(bySize.slice(0, most - 1));
    const rest = parts.filter((part) => !kept.has(part));
    const values = data.map((_, row) => {
      const own = rest.flatMap((part) => part.values[row] ?? []);
      return own.length > 0 ? sumOf(own) : null;
    });
    parts = parts.filter((part) => kept.has(part));
    // At the end, however large it is.
    const color = toneStyle("neutral").color;
    parts.push({ key: "other of the series", label: otherLabel, color, values, sum: -1 / 0 });
  }
  const values = parts.map((part) => part.values);

  /** Which side of the middle each part of a diverging bar lies on, by all of them: a hidden one moves nobody across. */
  const sides = new Map<number, -1 | 0 | 1>();
  const stacks = names.map((name): Stack => {
    const own = parts.flatMap(({ stack = "" }, s) => (stack === name ? [s] : []));
    if (diverging) {
      const middle = own.findIndex((s) => parts[s]?.key === neutral);
      const half = middle < 0 ? Math.floor(own.length / 2) : middle;
      const before = own.slice(0, half);
      const after = own.slice(middle < 0 ? half : half + 1);
      for (const s of before) sides.set(s, -1);
      for (const s of after) sides.set(s, 1);
      if (middle >= 0) sides.set(own[middle] as number, 0);
      // The full colour at the ends, and a lighter one towards the middle.
      const tint = (list: readonly number[], color: string) => {
        list.forEach((s, i) => {
          const part = parts[s];
          if (part && !given[s]?.color) part.color = shadeOf(color, i).fill;
        });
      };
      tint(before, seriesStyle(1).color);
      tint([...after].reverse(), seriesStyle(0).color);
      const straddles = parts[own[middle] ?? -1];
      if (straddles && !given[own[middle] as number]?.color) {
        straddles.color = shadeOf(toneStyle("neutral").color, 1).fill;
      }
      return {
        name,
        parts: [...own.slice(middle, middle < 0 ? 0 : middle + 1), ...before.reverse(), ...after],
      };
    }
    const sumAt = (s: number) => parts[s]?.sum ?? 0;
    if (order === "largest-first") own.sort((a, b) => sumAt(b) - sumAt(a));
    return { name, parts: own };
  });

  const spansOf = (shown: readonly number[]): (StackSpan | null)[][] => {
    const all = shown.map(() => [] as (StackSpan | null)[]);
    for (const { parts: own } of stacks) {
      const lying = own.filter((s) => shown.includes(s));
      const lines = lying.map((s) => values[s] ?? []);
      const placed = stackValues(lines, { offset: inParts ? "percent" : "sign" });
      const known = data.map((_, row) => lines.some((line) => (line[row] ?? null) !== null));
      const left = lying.map((s) => sides.get(s) === -1);
      const ends = data.map(() => [0, 0] as [number, number]);
      lying.forEach((s, i) => {
        all[shown.indexOf(s)] = data.map((_, row) => {
          const span = placed[i]?.[row];
          if (!known[row] || !span) return null;
          if (!inParts) return span;
          const length = (span.to - span.from) / 100;
          if (!diverging) return { from: span.from / 100, to: span.to / 100 };
          const end = ends[row] as [number, number];
          if (sides.get(s) === 0) {
            end[0] = -length / 2;
            end[1] = length / 2;
            return { from: end[0], to: end[1] };
          }
          const side = left[i] ? 0 : 1;
          const from = end[side];
          end[side] += left[i] ? -length : length;
          return { from, to: end[side] };
        });
      });
    }
    return all;
  };

  const percent = new Intl.NumberFormat(resolved, shareFormat);
  const stackOf = (s: number) => stacks.find((stack) => stack.parts.includes(s));
  const shareAt = (s: number, row: number, shown: readonly number[]) => {
    const own = shown.filter((other) => stackOf(other) === stackOf(s));
    const whole = own.map((other) => Math.max(0, values[other]?.[row] ?? 0));
    return sumOf(whole) > 0
      ? percent.format((shares(whole)[own.indexOf(s)] ?? 0) / 100)
      : undefined;
  };
  const showsTotals = !inParts && (labels === "total" || labels === "both");
  const showsParts = labels === "parts" || labels === "both";

  const number = exactFormat(values.flat(), resolved, format);
  const totalLabel = props.text?.total ?? "Total";
  const noValueLabel = props.noValueLabel ?? "No data";
  const textAt = (s: number, row: number) => {
    const value = values[s]?.[row] ?? null;
    return value === null ? noValueLabel : number.format(value);
  };
  const totalAt = (own: readonly number[], row: number) => {
    const present = own.flatMap((s) => values[s]?.[row] ?? []);
    return present.length > 0 ? sumOf(present) : null;
  };
  const writeTotal = (sum: number | null) => (sum === null ? noValueLabel : number.format(sum));

  /** The parts of one bar and their sum, for the tooltip and the slider. */
  const detailsOf = ({ parts: all }: Stack, row: number, frame: ChartFrameView) => {
    const own = all.filter((s) => !frame.series[s]?.hidden).sort((a, b) => a - b);
    const lines = own.map((s): ChartGivenDetail => {
      const value = values[s]?.[row] ?? null;
      return {
        key: parts[s]?.key ?? "",
        label: parts[s]?.label ?? "",
        value,
        text: textAt(s, row),
        note: inParts && value !== null ? shareAt(s, row, own) : undefined,
        series: s,
      };
    });
    if (total && own.length > 1) {
      const sum = totalAt(own, row);
      lines.push({
        key: "total",
        label: totalLabel,
        value: sum,
        text: writeTotal(sum),
        total: true,
      });
    }
    return lines;
  };

  // Room for the sums beyond the longest bars, of the parts that show.
  const reach = showsTotals
    ? data.flatMap((_, row) =>
        stacks.map(({ parts: own }) => {
          const present = own.flatMap((s) =>
            hidden.includes(parts[s]?.key ?? "") ? [] : (values[s]?.[row] ?? []),
          );
          const up = sumOf(present.filter((value) => value > 0));
          const down = sumOf(present.filter((value) => value < 0));
          const more = upright ? 1 + 18 / nominal[size] : 1.16;
          return (up + down < 0 ? down : up) * more;
        }),
      )
    : undefined;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      data={data}
      index={index as never}
      series={parts.map(({ key, label, color }) => ({ key: key as never, label, color }))}
      values={values}
      spans={spansOf}
      stacked
      mode="band"
      orientation={orientation}
      swatch="bar"
      size={size}
      format={format}
      locale={locale}
      total={total && !several}
      noteAt={inParts ? shareAt : undefined}
      reach={reach}
      max={layout === "percent" ? 1 : undefined}
      // Which side of the middle a share lies on is no sign of it.
      levelFormat={inParts ? { ...shareFormat, signDisplay: "never" } : undefined}
      axisFormat={inParts ? { ...(axisFormat ?? shareFormat), signDisplay: "never" } : axisFormat}
      // Two sides take twice the stretches, or a long one would leave half of the plot empty.
      valueAxis={diverging ? { ticks: { sm: 4, md: 6, lg: 8 }[size], ...valueAxis } : valueAxis}
      emphasis={highlight}
      hiddenSeries={hidden}
      onHiddenSeriesChange={setHidden}
      rowHeight={
        !upright && several
          ? Math.max({ sm: 1.5, md: 2.25, lg: 3 }[size], stacks.length * 1.125 + 0.5)
          : undefined
      }
      // An average of sums has no place among shares, nor one of several bars on any of them.
      annotations={
        inParts || several
          ? annotations?.filter(({ type }) => !["average", "median", "trend"].includes(type))
          : annotations
      }
      tooltip={
        tooltip && upright && !several
          ? { sort: "stack", ...(tooltip === true ? {} : tooltip) }
          : tooltip
      }
      marks={
        several
          ? (frame) =>
              frame.visible.flatMap((row) =>
                stacks.map((stack, i) => {
                  const { from, to } = placeOf(frame, row, i, stacks.length);
                  const [middle, length] = [(from + to) / 2, to - from];
                  // The arrows go to the nearest bar of the next row: the one of the same stack.
                  const across = 50 + i / 1000;
                  return {
                    id: stack.name ? `${frame.ids[row]} ${stack.name}` : (frame.ids[row] as string),
                    row,
                    ...(upright
                      ? { x: middle, y: across, width: length, height: 100 }
                      : { x: across, y: middle, width: 100, height: length }),
                    title: stack.name ? `${frame.rows[row]}, ${stack.name}` : frame.rows[row],
                    details: detailsOf(stack, row, frame),
                  };
                }),
              )
          : undefined
      }
      // A sum over all bars of a group would be one of nothing.
      table={
        several && total && data.length <= 500
          ? {
              head: [
                props.indexLabel ?? index,
                ...stacks.flatMap(({ name, parts: own }) => [
                  ...own.map((s) => parts[s]?.label ?? ""),
                  name ? `${totalLabel}, ${name}` : totalLabel,
                ]),
              ],
              rows: data.map((item, row) => ({
                header: labelOf(item, index),
                cells: stacks.flatMap(({ parts: own }) => [
                  ...own.map((s) => textAt(s, row)),
                  writeTotal(totalAt(own, row)),
                ]),
              })),
            }
          : undefined
      }
      className={cn(
        "**:data-pointed:outline-2 **:data-pointed:outline-foreground **:data-pointed:-outline-offset-2",
        fill === "solid" && solid,
        ownAxis && "**:data-[slot=stacked-bar-chart-value-labels]:invisible",
        className,
      )}
    >
      <ChartPlot>
        {several ? <BarPlace /> : null}
        <Bars
          stacks={stacks}
          barSize={barSize}
          partText={
            showsParts
              ? (s, row, shown) => (inParts ? shareAt(s, row, shown) : undefined) ?? textAt(s, row)
              : undefined
          }
          totals={showsTotals}
        />
      </ChartPlot>
      {ownAxis ? <MiddleAxis /> : null}
      {children}
    </ChartFrame>
  );
});

/** Bars built from parts: sums, shares, answers around a middle, or several stacks side by side. */
export const StackedBarChart = Chart as unknown as <T extends object>(
  props: StackedBarChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
