"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
} from "react";
import {
  type ChartFrameView,
  type ChartGivenDetail,
  drawnRows,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { seriesStyle, toneStyle } from "../../lib/chart-marks.js";
import { readRows } from "../../lib/chart-row-names.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import type { IndexScaleKind } from "../../lib/chart-scales.js";
import { type ChartCurve, layerPolygons } from "../../lib/chart-shapes.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { tooltipLines } from "../../lib/chart-tooltip-lines.js";
import {
  type ChartSeries,
  colorOf,
  exactFormat,
  type LabelKey,
  type NumericKey,
  type Point,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartLines } from "./chart-lines.js";

/** What the first line is set against, when that is one number for all rows. */
export interface DifferenceChartLevel {
  value: number;
  label: string;
  color?: string | undefined;
}

/** Where one of the two values is missing there is no fill, and the other line goes on. */
export interface DifferenceChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row for each point in time. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  /** The line one follows, such as the income. */
  first: ChartSeries<NumericKey<T>>;
  /** What it is set against: a second line, such as the plan, or one number. */
  second: ChartSeries<NumericKey<T>> | DifferenceChartLevel;
  /** Names the difference where the first is larger, smaller, or neither. Default "Above", "Below" and "Equal". */
  aboveLabel?: string | undefined;
  belowLabel?: string | undefined;
  equalLabel?: string | undefined;
  /** Whether the space says good and bad, or has the colour of the line that is ahead. Default "up-down". */
  tone?: "up-down" | "series" | undefined;
  /** Default "above". "below" is for costs and waiting times: the tones change places, and the words stay. */
  goodWhen?: "above" | "below" | undefined;
  /** Adds the sum of the differences up to each row to tooltip, slider and table. Default false. */
  total?: boolean | undefined;
  /** Names that sum. Default "Total so far". */
  totalLabel?: string | undefined;
  /** Header of the table's column. Default "Difference". */
  differenceLabel?: string | undefined;
  /**
   * The sentence at the end of the summary, with places for {first}, {second}, {above}, {below} and {count}. Default
   * "{first} is above {second} in {above} of {count} rows and below in {below}."
   */
  differenceNote?: string | undefined;
  /** Default "linear". */
  curve?: Extract<ChartCurve, "smooth" | "linear" | "step"> | undefined;
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** Whether the value axis fits the data, or always has zero. Default "data". */
  baseline?: "data" | "zero" | undefined;
}

export type DifferenceChartProps<T extends object = object> = DifferenceChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<DifferenceChartOwnProps<object>, "index" | "first" | "second" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    first: ChartSeries;
    second: ChartSeries | DifferenceChartLevel;
    idKey?: never | undefined;
  };

/** The key of a second line that is one number, and has no field. Nobody calls a field so, as they do "level". */
const LEVEL = "fixed level";

/** From which to which place a list has values without a gap. One alone is too short for a fill. */
function runsOf(list: readonly (number | null)[]): [from: number, to: number][] {
  const runs: [number, number][] = [];
  list.forEach((value, i) => {
    if (value === null || Number.isNaN(value)) return;
    const open = runs[runs.length - 1];
    if (open && open[1] === i - 1) open[1] = i;
    else runs.push([i, i]);
  });
  return runs.filter(([from, to]) => to > from);
}

/** The two lines, as long as both are to be seen. */
const pairOf = ({ series: [first, second] }: ChartFrameView) =>
  first && second && !first.hidden && !second.hidden ? ([first, second] as const) : null;

/**
 * The space between the lines. Each part is what lies under one line and over the other, cut out by the drawn curves
 * themselves: so it changes exactly where they cross, however they bend, and nothing has to look for that place.
 */
function Spaces({
  curve,
  colors,
}: {
  curve: ChartCurve;
  colors: { above: string; below: string };
}) {
  const frame = useChartFrame("DifferenceChart");
  const { slot } = frame;
  const rows = drawnRows(frame);
  const places = [0, 1].map((s) =>
    rows.map((row) => {
      const value = frame.values[s]?.[row] ?? null;
      return value === null || Number.isNaN(frame.x(row)) ? null : frame.y(value);
    }),
  );
  const { values, reveal } = useChartMotion(places, {
    ref: frame.plotRef,
    series: frame.series.map(({ key }) => key),
    keys: rows.map((row) => frame.ids[row] as string),
    animate: frame.animate,
  });
  const pair = pairOf(frame);
  if (!pair) return null;
  const xs = rows.map((row) => frame.x(row));
  const lines = [values[0] ?? [], values[1] ?? []] as const;
  const whole = lines.map(runsOf);
  const both = runsOf(xs.map((_, i) => (lines[0][i] == null || lines[1][i] == null ? null : 0)));

  /** What lies under a line and what lies over it, all along the run that holds `from`. */
  const sides = (s: 0 | 1, from: number) => {
    const run = whole[s]?.find(([start, end]) => from >= start && from <= end);
    if (!run) return ["", ""];
    // The whole run and not only the part with both: a curve bends by its neighbours, and has to lie on its line.
    const points: Point[] = [];
    for (let i = run[0]; i <= run[1]; i++) {
      points.push({ x: xs[i] as number, y: lines[s][i] as number });
    }
    const level = (y: number) =>
      [points[0], points[points.length - 1]].map((end) => ({ x: (end as Point).x, y }));
    return layerPolygons(
      [
        { upper: points, lower: level(100) },
        { upper: level(0), lower: points },
      ],
      curve,
    );
  };
  const faded = pair.some(({ dimmed }) => dimmed);

  return (
    <div
      data-slot={`${slot}-spaces`}
      aria-hidden="true"
      className={cn(
        "absolute inset-0 transition-opacity duration-150 motion-reduce:transition-none",
        faded && "opacity-20",
      )}
      style={reveal < 1 ? { clipPath: `inset(0 ${round((1 - reveal) * 100)}% 0 0)` } : undefined}
    >
      {both.map(([from, to]) => {
        const [underFirst, overFirst] = sides(0, from);
        const [underSecond, overSecond] = sides(1, from);
        const stretch = {
          clipPath: `inset(0 ${round(100 - (xs[to] as number))}% 0 ${round(xs[from] as number)}%)`,
        };
        return (["above", "below"] as const).map((side) => {
          const above = side === "above";
          return (
            <span
              key={`${rows[from]} ${side}`}
              data-slot={`${slot}-stretch`}
              className="absolute inset-0"
              style={stretch}
            >
              <span
                data-slot={`${slot}-side`}
                className="absolute inset-0"
                style={{ clipPath: above ? underFirst : overFirst }}
              >
                <span
                  data-slot={`${slot}-space`}
                  data-side={side}
                  className={cn(
                    "absolute inset-0 [print-color-adjust:exact]",
                    above
                      ? "bg-[color-mix(in_oklab,var(--chart-color)_22%,transparent)]"
                      : "bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--chart-color)_60%,transparent)_0_1px,color-mix(in_oklab,var(--chart-color)_16%,transparent)_1px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[repeating-linear-gradient(135deg,CanvasText_0_1px,transparent_1px_6px)]",
                  )}
                  style={{ ...colorOf(colors[side]), clipPath: above ? overSecond : underSecond }}
                />
              </span>
            </span>
          );
        });
      })}
    </div>
  );
}

/** A bracket between the two lines at the row one is on, with the difference beside it where there is room. */
function Bracket({ textOf }: { textOf: (row: number) => string }) {
  const frame = useChartFrame("DifferenceChart");
  const { row } = useChartActive("DifferenceChart");
  if (row === null || !pairOf(frame)) return null;
  const [first, second] = [frame.values[0]?.[row] ?? null, frame.values[1]?.[row] ?? null];
  const x = frame.x(row);
  if (first === null || second === null || first === second || Number.isNaN(x)) return null;
  const [a, b] = [frame.y(first), frame.y(second)];
  // The tooltip stands on the side with more room, and this on the other.
  const start = x < 50;
  const style: CSSProperties = {
    left: `${round(x)}%`,
    top: `${round(Math.min(a, b))}%`,
    height: `${round(Math.abs(a - b))}%`,
    translate: start ? "-100% 0" : undefined,
  };
  return (
    <span
      data-slot={`${frame.slot}-bracket`}
      data-side={start ? "start" : "end"}
      dir="ltr"
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute flex w-2 items-center border-foreground/70 border-y forced-colors:border-[CanvasText] print:hidden",
        start ? "justify-end border-s" : "border-e",
      )}
      style={style}
    >
      {x > 14 && x < 86 ? (
        <span
          data-slot={`${frame.slot}-bracket-text`}
          className="mx-2.5 shrink-0 whitespace-nowrap rounded-xs bg-card/85 px-1 font-medium text-foreground tabular-nums leading-4"
        >
          <bdi>{textOf(row)}</bdi>
        </span>
      ) : null}
    </span>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function DifferenceChart(
  {
    data,
    index,
    first,
    second,
    aboveLabel = "Above",
    belowLabel = "Below",
    equalLabel = "Equal",
    tone = "up-down",
    goodWhen = "above",
    total = false,
    totalLabel = "Total so far",
    differenceLabel = "Difference",
    differenceNote = "{first} is above {second} in {above} of {count} rows and below in {below}.",
    curve = "linear",
    baseline = "data",
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const { format, noValueLabel = "No data", indexScale, timeZone } = props;
  const locale = useFormatLocale(props.locale);
  const level = "value" in second ? second : null;
  const lines = [
    { key: first.key, label: first.label, color: seriesStyle(0, first.color).color },
    {
      key: level ? LEVEL : (second as ChartSeries).key,
      label: second.label,
      color: second.color ?? "var(--muted-foreground, GrayText)",
    },
  ] as const;
  const values = [
    data.map((row) => readValue(row, first.key)),
    data.map((row) =>
      level ? (Number.isFinite(level.value) ? level.value : null) : readValue(row, lines[1].key),
    ),
  ] as const;
  const differences = values[0].map((value, row) => {
    const other = values[1][row] ?? null;
    return value === null || other === null ? null : value - other;
  });
  const { names, order } = readRows(data, index, { kind: indexScale, locale, timeZone });
  // From left to right, whichever row comes first in the data.
  const sums: (number | null)[] = data.map(() => null);
  let sum: number | null = null;
  for (const row of order) {
    const difference = differences[row] ?? null;
    if (difference !== null) sum = (sum ?? 0) + difference;
    sums[row] = sum;
  }

  // One format for both lines and what lies between them, or 0.12 less 0.1 would read 0.
  const all = [...values[0], ...values[1]];
  const plain = exactFormat(all, locale, format);
  const signed = exactFormat([...all, ...differences], locale, {
    ...format,
    signDisplay: "exceptZero",
  });
  const share = new Intl.NumberFormat(locale, {
    style: "percent",
    signDisplay: "exceptZero",
    maximumFractionDigits: 1,
  });
  const write = (value: number | null | undefined) =>
    value == null ? noValueLabel : plain.format(value);
  const writeSigned = (value: number | null | undefined) =>
    value == null ? noValueLabel : signed.format(value);
  /** The difference as a share of the second value, which says nothing from zero or below. */
  const shareAt = (row: number) => {
    const [difference, other] = [differences[row] ?? null, values[1][row] ?? null];
    return difference === null || other === null || other <= 0
      ? undefined
      : share.format(difference / other);
  };
  const nameOf = (difference: number) =>
    difference > 0 ? aboveLabel : difference < 0 ? belowLabel : equalLabel;

  const details = (row: number, shown: readonly number[]): ChartGivenDetail[] => {
    const list: ChartGivenDetail[] = lines.map(({ key, label }, s) => ({
      key,
      label,
      value: values[s]?.[row] ?? null,
      text: write(values[s]?.[row]),
      series: s,
    }));
    const difference = differences[row] ?? null;
    if (shown.length < 2) return list;
    if (difference !== null) {
      list.push({
        key: "difference",
        label: nameOf(difference),
        value: difference,
        text: writeSigned(difference),
        note: shareAt(row),
      });
    }
    if (total && sums[row] != null) {
      list.push({
        key: "total",
        label: totalLabel,
        value: sums[row] ?? null,
        text: writeSigned(sums[row]),
        total: true,
      });
    }
    return list;
  };

  const [good, bad] = [toneStyle("up").color, toneStyle("down").color];
  const colors =
    tone === "series"
      ? { above: lines[0].color, below: lines[1].color }
      : goodWhen === "above"
        ? { above: good, below: bad }
        : { above: bad, below: good };
  const known = differences.filter((difference) => difference !== null);

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="difference-chart"
      className={cn(tooltipLines, className)}
      data={data}
      index={index as never}
      series={lines as never}
      // Without the first line a chart of one number is empty.
      values={level && values[0].every((value) => value === null) ? [values[0], values[0]] : values}
      baseline={baseline}
      details={details}
      summaryNote={
        known.length > 0
          ? fillTemplate(differenceNote, {
              first: first.label,
              second: second.label,
              above: known.filter((difference) => difference > 0).length,
              below: known.filter((difference) => difference < 0).length,
              count: known.length,
            })
          : undefined
      }
      table={{
        head: [
          props.indexLabel ?? index,
          first.label,
          second.label,
          differenceLabel,
          ...(total ? [totalLabel] : []),
        ],
        rows: names.map((header, row) => {
          const part = shareAt(row);
          return {
            header,
            cells: [
              write(values[0][row]),
              write(values[1][row]),
              `${writeSigned(differences[row])}${part ? ` (${part})` : ""}`,
              ...(total ? [writeSigned(sums[row])] : []),
            ],
          };
        }),
      }}
    >
      <ChartPlot>
        <Spaces curve={curve} colors={colors} />
        <ChartLines keys={[lines[1].key]} curve={curve} strokeWidth={1.5} />
        <ChartLines keys={[lines[0].key]} curve={curve} />
        <Bracket textOf={(row) => writeSigned(differences[row])} />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** Two lines with the space between them coloured by which one is ahead: actual against plan, income against costs. */
export const DifferenceChart = Chart as unknown as <T extends object>(
  props: DifferenceChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
