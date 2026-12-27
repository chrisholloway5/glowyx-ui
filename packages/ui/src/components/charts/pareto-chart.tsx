"use client";

import { type ForwardedRef, forwardRef, type ReactElement, type RefAttributes } from "react";
import { shownSeries, useChartFrame } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { centredInside } from "../../lib/chart-axis-math.js";
import { cumulative } from "../../lib/chart-stats.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  colorOf,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
  valueFormat,
} from "../../lib/chart-utils.js";
import { ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartPath } from "./chart-lines.js";

export interface ParetoChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row for each cause, in any order: the chart sorts them and adds them up. */
  data: readonly T[];
  /** The field that names the causes. */
  index: LabelKey<T>;
  /** The field with their numbers. A row without one, or with one below zero, is left out and counted in the summary. */
  valueKey: NumericKey<T>;
  /** What the numbers are, in the legend and the tooltip. Default "Value". */
  valueLabel?: string | undefined;
  /** Any CSS colour for the bars. Default the first chart colour. */
  color?: string | undefined;
  /** The share that the first causes together have to reach to stand out, from 0 to 1. `false` for none. Default 0.8. */
  threshold?: number | false | undefined;
  /** Of more causes, the smallest become one bar at the end. Default 12. */
  maxBars?: number | undefined;
  /** The name of that bar. A row of the data that has this name goes into it. Default "Other". */
  otherLabel?: string | undefined;
  /** The name of the line. Default "Running share". */
  cumulativeLabel?: string | undefined;
  /** Header of the hidden table's column of shares. Default "Share". */
  shareLabel?: string | undefined;
  /** Writes each value at its bar. Default "none". */
  labels?: "none" | "values" | undefined;
  /** "horizontal" has the bars below each other, for long names. Default "vertical". */
  orientation?: "vertical" | "horizontal" | undefined;
  /** For the summary. Default "{name} is the largest with {value}, {share}." */
  largestText?: string | undefined;
  /** For the summary. Default "{count} of {total} causes make up {share}." */
  thresholdText?: string | undefined;
  /** For the summary. Default "Not shown, without a value or with one below zero: {count}." */
  leftOutText?: string | undefined;
}

export type ParetoChartProps<T extends object = object> = ParetoChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue" | "color">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<ParetoChartOwnProps<object>, "index" | "valueKey" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue" | "color"> & {
    index: string;
    valueKey: string;
    idKey?: string | undefined;
  };

/** The line's key among the series, which no field of the data is likely to have. */
const LINE = "running-share";
/** In rem, when horizontal: room for a name on two lines, but for the smallest. */
const rowHeights = { sm: 1.625, md: 2.25, lg: 3 } as const;
/** What sums of shares may miss by. */
const NOISE = 1e-9;

/** The places of the two directions, whichever way the bars go. */
const placed = (upright: boolean, along: number, level: number) =>
  upright ? { x: along, y: level } : { x: level, y: along };

/** The level where the first causes are enough, up to the line and down to the bar that gets it there. */
function Threshold({
  share,
  reached,
  vital,
  text,
}: {
  share: number;
  /** The row where the line reaches it. */
  reached: number;
  /** Whether that row is a cause, and not the rest of them. */
  vital: boolean;
  text: string;
}) {
  const frame = useChartFrame("ParetoChart");
  const { slot, values } = frame;
  if (shownSeries(frame, [LINE], "ParetoChart").length === 0) return null;
  const upright = frame.orientation === "vertical";
  const write = (along: number, place: number) => {
    const { x, y } = placed(upright, along, place);
    return `${round(x)} ${round(y)}`;
  };

  const level = frame.y(share, "end");
  const at = frame.x(reached);
  // Where the line crosses it: on the way from the bar before.
  const before = values[1]?.[reached - 1];
  const step = (values[1]?.[reached] ?? 0) - (before ?? 0);
  const cross =
    before === undefined || before === null || step <= 0
      ? at
      : frame.x(reached - 1) + ((share - before) / step) * (at - frame.x(reached - 1));
  const top = frame.y(values[0]?.[reached] ?? 0);
  // A first bar that is enough by itself is higher than the level.
  const drops = vital && (upright ? top > level : top < level);
  return (
    <>
      <ChartPath
        d={`M${write(cross, level)}L${write(100, level)}${drops ? `M${write(at, level)}L${write(at, top)}` : ""}`}
        dash="3 3"
        strokeWidth={1}
      />
      <span
        data-slot={`${slot}-threshold`}
        aria-hidden="true"
        className="absolute rounded-sm border border-border bg-card px-1 text-foreground tabular-nums leading-4 [print-color-adjust:exact]"
        style={
          upright
            ? { left: "100%", top: `${round(level)}%`, translate: "-100% -50%" }
            : { left: `${round(level)}%`, bottom: 0, translate: centredInside(level) }
        }
        suppressHydrationWarning
      >
        {text}
      </span>
    </>
  );
}

/** The line from the top of the first bar to all of them. */
function RunningShare() {
  const frame = useChartFrame("ParetoChart");
  const { slot, visible, values } = frame;
  const { values: moved } = useChartMotion(
    [visible.map((row) => frame.y(values[1]?.[row] ?? 0, "end"))],
    {
      ref: frame.plotRef,
      series: [LINE],
      keys: visible.map((row) => frame.ids[row] as string),
      animate: frame.animate,
    },
  );
  const [item] = shownSeries(frame, [LINE], "ParetoChart");
  if (!item) return null;
  const upright = frame.orientation === "vertical";
  const points = visible.map((row, i) => placed(upright, frame.x(row), moved[0]?.[i] ?? 0));
  return (
    <>
      <ChartPath points={points} series={LINE} dash="" />
      {points.map(({ x, y }, i) => (
        <span
          key={visible[i]}
          data-slot={`${slot}-dot`}
          aria-hidden="true"
          className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
          style={{ ...colorOf(item.color), left: `${round(x)}%`, top: `${round(y)}%` }}
        />
      ))}
    </>
  );
}

/** The shares above a horizontal chart. An upright one has them on its second axis. */
function UpperAxis() {
  const { slot, orientation, endTicks } = useChartFrame("ParetoChart");
  if (orientation === "vertical") return null;
  return (
    <div
      data-slot={`${slot}-upper-axis`}
      aria-hidden="true"
      className="relative h-4 text-muted-foreground tabular-nums leading-4 [grid-area:above]"
    >
      {endTicks.map(({ value, place, text }, i) => (
        <span
          key={value}
          data-slot={`${slot}-upper-tick`}
          className={i % 2 === 1 ? "absolute top-0 @max-sm:hidden" : "absolute top-0"}
          style={{ left: `${round(place)}%`, translate: centredInside(place) }}
        >
          <bdi suppressHydrationWarning>{text}</bdi>
        </span>
      ))}
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function ParetoChart(
  {
    data,
    index,
    valueKey,
    valueLabel = "Value",
    color,
    threshold = 0.8,
    maxBars = 12,
    otherLabel = "Other",
    cumulativeLabel = "Running share",
    shareLabel = "Share",
    labels = "none",
    orientation = "vertical",
    largestText = "{name} is the largest with {value}, {share}.",
    thresholdText = "{count} of {total} causes make up {share}.",
    leftOutText = "Not shown, without a value or with one below zero: {count}.",
    idKey,
    valueAxis,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(props.locale);
  const known = data.flatMap((row) => {
    const value = readValue(row, valueKey);
    return value === null || value < 0 ? [] : [{ row, value, name: labelOf(row, index) }];
  });
  // What the data itself calls the rest is no cause, however large it is.
  const causes = known.filter(({ name }) => name !== otherLabel).sort((a, b) => b.value - a.value);
  const own = known.filter(({ name }) => name === otherLabel);
  const most = Math.max(2, maxBars);
  const bars =
    causes.length + Math.min(1, own.length) > most ? causes.slice(0, most - 1) : [...causes];
  const rest = [...causes.slice(bars.length), ...own];
  if (rest.length > 0) {
    bars.push({
      row: {
        ...(rest.length === 1 ? rest[0]?.row : { [idKey ?? index]: otherLabel }),
        [index]: otherLabel,
      },
      value: rest.reduce((sum, { value }) => sum + value, 0),
      name: rest.length > 1 ? `${otherLabel} (${rest.length})` : otherLabel,
    });
  }

  const values = bars.map(({ value }) => value);
  const sums = cumulative(values);
  const total = sums[sums.length - 1] ?? 0;
  const running = sums.map((sum) => (sum ?? 0) / total);
  // Without a sum there are no shares, and nothing to draw.
  const empty = !(total > 0);

  const limit = threshold !== false && threshold > 0 && threshold <= 1 && !empty ? threshold : null;
  const reached = limit === null ? -1 : running.findIndex((share) => share >= limit - NOISE);
  const vital = reached >= 0 && !(rest.length > 0 && reached === bars.length - 1);

  const percent = valueFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const number = exactFormat(values, locale, props.format);
  const shareAt = (row: number) => percent.format((values[row] ?? 0) / total);
  const summary = [
    fillTemplate(largestText, {
      name: bars[0]?.name ?? "",
      value: number.format(values[0] ?? 0),
      share: shareAt(0),
    }),
    vital &&
      fillTemplate(thresholdText, {
        count: reached + 1,
        total: causes.length,
        share: percent.format(running[reached] ?? 0),
      }),
    known.length < data.length && fillTemplate(leftOutText, { count: data.length - known.length }),
  ];

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="pareto-chart"
      data={empty ? [] : bars.map(({ row }) => row)}
      index={index as never}
      idKey={idKey as never}
      rowText={(row) => bars[row]?.name ?? ""}
      series={[
        { key: valueKey as never, label: valueLabel, color, swatch: "bar" },
        {
          key: LINE as never,
          label: cumulativeLabel,
          color: "var(--foreground, currentColor)",
          axis: "end",
          swatch: "dot",
          format: { style: "percent", maximumFractionDigits: 1 },
        },
      ]}
      values={empty ? [] : [values, running]}
      mode="band"
      orientation={orientation}
      rowHeight={rowHeights[props.size ?? "md"]}
      // From the largest down, unless one is picked.
      cursor={{ start: (props.value ?? props.defaultValue) ? undefined : 0 }}
      valueAxis={valueAxis}
      // One end for both: 100% stands at the sum, or the line would cross the bars anywhere.
      min={0}
      max={empty ? undefined : total}
      secondAxis={{ min: 0, max: 1, format: { style: "percent" } }}
      noteAt={(series, row) => (series === 0 ? shareAt(row) : undefined)}
      summaryText={summary.filter(Boolean).join(" ")}
      table={{
        head: [props.indexLabel ?? index, valueLabel, shareLabel, cumulativeLabel],
        rows: bars.map(({ name, value }, row) => ({
          header: name,
          cells: [number.format(value), shareAt(row), percent.format(running[row] ?? 0)],
        })),
      }}
    >
      <ChartPlot>
        <ChartBars
          keys={[valueKey]}
          fill="solid"
          barSize="full"
          gap={4}
          labels={labels === "values" ? "auto" : "none"}
          dim={vital ? (row) => row > reached : undefined}
        />
        {/* Over the bars: a last one that is higher would hide the share. */}
        {limit === null ? null : (
          <Threshold share={limit} reached={reached} vital={vital} text={percent.format(limit)} />
        )}
        <RunningShare />
      </ChartPlot>
      {valueAxis?.hidden ? null : <UpperAxis />}
      {children}
    </ChartFrame>
  );
});

/** Causes from the largest to the smallest, with a line of what they make up together. */
export const ParetoChart = Chart as unknown as <T extends object>(
  props: ParetoChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
