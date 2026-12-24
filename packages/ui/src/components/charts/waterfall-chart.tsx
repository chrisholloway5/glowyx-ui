"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
} from "react";
import { useChartFrame } from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { toneStyle } from "../../lib/chart-marks.js";
import type { StackSpan } from "../../lib/chart-shapes.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import {
  type WaterfallKind,
  type WaterfallStep,
  waterfallSteps,
} from "../../lib/waterfall-steps.js";
import { ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, type ChartFrameText, ChartPlot } from "./chart-frame.js";

/** The words the chart writes itself, for another language. Places in braces are filled in. */
export interface WaterfallChartText extends ChartFrameText {
  /** Names the value of a step in the table. Default "Change". */
  step: string;
  /** Names the sum so far, after a step. Default "Running total". */
  running: string;
  /** The summary. Default "From {start} at {from} to {end} at {to}." */
  way: string;
  /** Default "The largest increase is {name} with {change}." and the same for a decrease. */
  mostUp: string;
  mostDown: string;
  /**
   * Below the chart, for a total that the rows before it don't come to. An empty text leaves it out. Default "{name} is
   * given as {given}, but the rows before it come to {sum}."
   */
  mismatch: string;
}

const english = {
  step: "Change",
  running: "Running total",
  way: "From {start} at {from} to {end} at {to}.",
  mostUp: "The largest increase is {name} with {change}.",
  mostDown: "The largest decrease is {name} with {change}.",
  mismatch: "{name} is given as {given}, but the rows before it come to {sum}.",
} satisfies Partial<WaterfallChartText>;

export interface WaterfallChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    "legend" | "hiddenSeries" | "defaultHiddenSeries" | "onHiddenSeriesChange" | "timeZone" | "text"
  > {
  /** One row for each step, in their order. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T>;
  /** The field with the change of each row: above zero is up, below is down. */
  valueKey: NumericKey<T>;
  /**
   * The field that says what a row is: "change", "total" or "subtotal". Rows without it are changes. A total with a value
   * sets the level, as a start does, and one without shows the sum so far; a subtotal is the same by another name.
   */
  kindKey?: LabelKey<T> | undefined;
  /** The name of a last bar with the sum, or false for none. After a row that is a total there is none. Default "Total". */
  total?: string | false | undefined;
  /** Default "vertical". */
  orientation?: "vertical" | "horizontal" | undefined;
  /** Thin lines from the end of each bar to the next one. Default true. */
  connectors?: boolean | undefined;
  /** At the bars: the change, or the sum after it. Totals have their value with both. Default "change". */
  labels?: "none" | "change" | "running" | undefined;
  /** Which steps are the good ones: costs should go down. It changes the two colours. Default "up". */
  goodWhen?: "up" | "down" | undefined;
  /**
   * The lower end of the axis. Above zero, small steps after a large start can be seen, and the totals get a break at their
   * foot. No step is ever cut: one that goes lower moves the end down.
   */
  min?: number | undefined;
  /** The upper end of the axis, or that of the highest bar. */
  max?: number | undefined;
  /** Names the three kinds of bars above the plot. Default true. */
  legend?: boolean | undefined;
  /** Default "Increase". */
  upLabel?: string | undefined;
  /** Default "Decrease". */
  downLabel?: string | undefined;
  /** What the totals are called in the legend and the tooltip. Default "Total". */
  totalSeriesLabel?: string | undefined;
  text?: Partial<WaterfallChartText> | undefined;
}

export type WaterfallChartProps<T extends object = object> = WaterfallChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<
  WaterfallChartOwnProps<object>,
  "index" | "valueKey" | "kindKey" | "idKey"
> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    valueKey: string;
    kindKey?: string | undefined;
    idKey?: string | undefined;
  };

/** The places of the three kinds of bars in the legend, which give them their fills: full, a tint, stripes. */
const TOTAL = 0;
const UP = 1;
const DOWN = 2;

/** The height of a label, as a share of a plot of each size. */
const airs = { sm: 0.22, md: 0.1, lg: 0.06 } as const;

const percent = (n: number) => `${round(n)}%`;
/** A minus sign: beside a plus the hyphen of most languages is short and low. */
const minus = (text: string) => text.replace("-", "\u2212");
const placeOf = ({ kind, from, to }: WaterfallStep) =>
  kind !== "change" ? TOTAL : to < from ? DOWN : UP;

const mark = "pointer-events-none absolute [print-color-adjust:exact]";

/** Where the bars are, as ChartBars draws them, and boxes beside them for either way that the chart runs. */
function useBars() {
  const frame = useChartFrame("WaterfallChart");
  const upright = frame.orientation === "vertical";
  /** Half of a bar's thickness. */
  const half = (row: number) => {
    const { from, to } = frame.extent(row);
    return `min(${percent((to - from) * 0.4)}, ${upright ? "1.5rem" : "0.75rem"})`;
  };
  const middle = (row: number) => (frame.extent(row).from + frame.extent(row).to) / 2;
  const box = (along: string, length: string, across: string): CSSProperties =>
    upright
      ? { left: along, width: length, top: across }
      : { top: along, height: length, left: across };
  /** Across a whole bar, and `more` pixels beyond it on both sides. */
  const over = (row: number, across: string, more = 0) =>
    box(
      `calc(${percent(middle(row))} - ${half(row)} - ${more}px)`,
      `calc(2 * ${half(row)} + ${2 * more}px)`,
      across,
    );
  return { frame, upright, half, middle, box, over };
}

/** Behind the bars: lines from one to the next, and a hairline for a step of zero. */
function Joints({ steps, connectors }: { steps: readonly WaterfallStep[]; connectors: boolean }) {
  const { frame, upright, half, middle, box, over } = useBars();
  const { slot, visible, y, ids, plotRef, animate } = frame;
  const { values, reveal } = useChartMotion(
    [visible.map((row) => (steps[row] ? y(steps[row].to) : null))],
    { ref: plotRef, series: ["to"], keys: visible.map((row) => ids[row] ?? ""), animate },
  );
  // A line runs past the place of a missing bar.
  const edge = (row: number) =>
    steps[row]?.kind === "change" && steps[row].change === null ? "0px" : half(row);

  return (
    <div
      data-slot={`${slot}-joints`}
      aria-hidden="true"
      className="absolute inset-0"
      // While the bars grow in, there is nothing yet to join.
      style={reveal < 1 ? { opacity: 0 } : undefined}
    >
      {visible.map((row, i) => {
        const step = steps[row];
        const level = values[0]?.[i] ?? null;
        if (!step || level === null) return null;
        const next = visible[i + 1];
        const zero = step.change === 0;
        return (
          <span key={row} data-slot={`${slot}-joint`}>
            {connectors && next !== undefined ? (
              <span
                data-slot={`${slot}-connector`}
                className={cn(
                  mark,
                  "border-muted-foreground border-dashed forced-colors:border-[CanvasText]",
                  upright ? "border-t" : "border-s",
                )}
                style={box(
                  `calc(${percent(middle(row))} + ${edge(row)})`,
                  `calc(${percent(middle(next) - middle(row))} - ${edge(row)} - ${edge(next)})`,
                  percent(level),
                )}
              />
            ) : null}
            {zero ? (
              <span
                data-slot={`${slot}-zero`}
                className={cn(
                  mark,
                  "bg-muted-foreground forced-colors:bg-[CanvasText]",
                  upright ? "h-0.5 -translate-y-1/2" : "w-0.5 -translate-x-1/2",
                )}
                style={over(row, percent(level))}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

/** Across the foot of the totals, where the axis doesn't begin at zero: `floor` is where they stand. */
function Breaks({ steps, floor }: { steps: readonly WaterfallStep[]; floor: number }) {
  const { frame, upright, over } = useBars();
  const { slot, visible, y } = frame;
  // On the bar's side of the axis.
  const across = `calc(${percent(y(floor))} ${floor > 0 === upright ? "-" : "+"} 0.625rem)`;
  return visible.map((row) =>
    steps[row] && steps[row].kind !== "change" ? (
      <span
        key={row}
        data-slot={`${slot}-break`}
        aria-hidden="true"
        className={cn(
          mark,
          "border-foreground bg-card forced-colors:border-[CanvasText]",
          upright
            ? "h-1.5 -translate-y-1/2 -skew-y-12 border-y"
            : "w-1.5 -translate-x-1/2 -skew-x-12 border-x",
        )}
        style={over(row, across, 3)}
      />
    ) : null,
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function WaterfallChart(
  {
    data,
    index,
    valueKey,
    kindKey,
    idKey,
    total = "Total",
    orientation = "vertical",
    connectors = true,
    labels = "change",
    goodWhen = "up",
    min,
    max,
    size = "md",
    legend = true,
    upLabel = "Increase",
    downLabel = "Decrease",
    totalSeriesLabel = "Total",
    text: ownText,
    format,
    locale: given,
    indexLabel,
    noValueLabel = "No data",
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const text = { ...english, ...ownText };

  let rows = data;
  let amounts = data.map((row) => readValue(row, valueKey));
  const kinds = data.map((row): WaterfallKind => {
    const kind = kindKey ? labelOf(row, kindKey) : "";
    return kind === "total" || kind === "subtotal" ? kind : "change";
  });
  // Without any number there is nothing to add up, and the chart is an empty one.
  const known = amounts.some((amount) => amount !== null);
  if (total !== false && known && kinds[kinds.length - 1] === "change") {
    rows = [...data, { [index]: total, ...(idKey ? { [idKey]: total } : {}) }];
    amounts = [...amounts, null];
    kinds.push("total");
  }
  const steps = known ? waterfallSteps(amounts, kinds) : [];

  // Totals stand on zero, or on the end of the axis that is nearest to it.
  const levels = steps.flatMap((step) =>
    step.kind === "change" ? [step.from, step.to] : [step.to],
  );
  const low = min === undefined ? undefined : Math.min(min, ...levels);
  const high = max === undefined ? undefined : Math.max(max, ...levels);
  const floor = Math.max(low ?? Number.NEGATIVE_INFINITY, Math.min(high ?? 0, 0));
  // A label beyond the outermost bar needs some of the plot, or it would cover the bar's end.
  const [bottom, top] = [low ?? Math.min(0, ...levels), high ?? Math.max(0, ...levels)];
  const air =
    labels === "none" ? 0 : (top - bottom) * (orientation === "vertical" ? airs[size] : 0.12);
  const spans = (shown: readonly number[]): (StackSpan | null)[][] =>
    shown.map((s) =>
      steps.map((step) => {
        if (placeOf(step) !== s || (step.kind === "change" && step.change === null)) return null;
        return { from: step.kind === "change" ? step.from : floor, to: step.to };
      }),
    );
  const values = [TOTAL, UP, DOWN].map((s) =>
    rows.map((_, row) => {
      const step = steps[row];
      return !step || placeOf(step) !== s ? null : step.kind === "change" ? step.change : step.to;
    }),
  );

  const all = [...levels, ...amounts];
  const plain = exactFormat(all, locale, format);
  const signed = exactFormat(all, locale, { ...format, signDisplay: "exceptZero" });
  const levelText = (level: number) => minus(plain.format(level));
  const changeText = (change: number | null) =>
    change === null ? noValueLabel : minus(signed.format(change));
  const nameOf = (row: number) => labelOf(rows[row] ?? {}, index);

  const colors = [toneStyle("up").color, toneStyle("down").color];
  if (goodWhen === "down") colors.reverse();

  const largest = (by: 1 | -1) => {
    let found = -1;
    steps.forEach(({ change }, row) => {
      if ((change ?? 0) * by > (steps[found]?.change ?? 0) * by) found = row;
    });
    return found;
  };
  const most = [
    [text.mostUp, largest(1)],
    [text.mostDown, largest(-1)],
  ] as const;
  const [first, last] = [steps[0], steps[steps.length - 1]];
  const mismatches = steps.flatMap(({ sum, to }, row) =>
    sum === undefined || !text.mismatch
      ? []
      : fillTemplate(text.mismatch, {
          name: nameOf(row),
          given: levelText(to),
          sum: levelText(sum),
        }),
  );
  const summary =
    first && last
      ? [
          fillTemplate(text.way, {
            start: nameOf(0),
            from: levelText(first.to),
            end: nameOf(steps.length - 1),
            to: levelText(last.to),
          }),
          ...most.flatMap(([words, row]) => {
            const change = steps[row]?.change ?? null;
            return change === null
              ? []
              : fillTemplate(words, { name: nameOf(row), change: changeText(change) });
          }),
        ].join(" ")
      : undefined;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="waterfall-chart"
      data={rows}
      index={index as never}
      idKey={idKey as never}
      series={[
        { key: "total" as never, label: totalSeriesLabel, color: toneStyle("total").color },
        { key: "up" as never, label: upLabel, color: colors[0] },
        { key: "down" as never, label: downLabel, color: colors[1] },
      ]}
      values={values}
      spans={spans}
      mode="band"
      orientation={orientation}
      swatch="bar"
      legend={legend}
      size={size}
      min={low}
      max={high}
      reach={[...(top > 0 ? [top + air] : []), ...(bottom < 0 ? [bottom - air] : [])]}
      format={format}
      locale={given}
      noValueLabel={noValueLabel}
      text={ownText}
      details={(row) => {
        const step = steps[row];
        if (!step) return [];
        const { kind, change, to } = step;
        const s = placeOf(step);
        if (kind !== "change") {
          return [
            { key: "total", label: totalSeriesLabel, value: to, text: levelText(to), series: s },
          ];
        }
        return [
          {
            key: "change",
            // Neither up nor down.
            label: change ? (s === UP ? upLabel : downLabel) : text.step,
            value: change,
            text: changeText(change),
            series: change ? s : undefined,
          },
          { key: "running", label: text.running, value: to, text: levelText(to) },
        ];
      }}
      table={{
        head: [indexLabel ?? index, text.step, text.running],
        rows: steps.map(({ kind, change, to }, row) => ({
          header: nameOf(row),
          cells: [kind === "change" ? changeText(change) : totalSeriesLabel, levelText(to)],
        })),
      }}
      summaryText={summary}
    >
      <ChartPlot>
        <Joints steps={steps} connectors={connectors} />
        <ChartBars
          layout="overlaid"
          labels={labels === "none" ? "none" : "outside"}
          labelText={(_, row) => {
            const step = steps[row];
            if (!step) return "";
            return labels === "running" || step.kind !== "change"
              ? levelText(step.to)
              : changeText(step.change);
          }}
        />
        {floor === 0 ? null : <Breaks steps={steps} floor={floor} />}
      </ChartPlot>
      {mismatches.length > 0 ? (
        <p
          data-slot="waterfall-chart-mismatch"
          className="wrap-break-word pt-2 text-muted-foreground"
        >
          {mismatches.join(" ")}
        </p>
      ) : null}
      {children}
    </ChartFrame>
  );
});

/** How a starting value becomes an end value, step by step. */
export const WaterfallChart = Chart as unknown as <T extends object>(
  props: WaterfallChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
