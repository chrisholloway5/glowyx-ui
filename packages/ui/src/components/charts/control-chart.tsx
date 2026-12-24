"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useEffect,
  useId,
} from "react";
import { useChartFrame } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { pointShapes } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import {
  type IndexScaleKind,
  type IndexScaleRow,
  indexScale as placeRows,
} from "../../lib/chart-scales.js";
import { formatTime } from "../../lib/chart-time.js";
import {
  colorOf,
  type LabelKey,
  labelOf,
  type NumericKey,
  type Point,
  readValue,
  round,
  valueFormat,
} from "../../lib/chart-utils.js";
import {
  type ControlKind,
  type ControlLimits,
  type ControlSignal,
  controlLimits,
  controlSignals,
} from "../../lib/control-chart-signals.js";
import { measuredFormat, measuredOptions } from "../../lib/density-chart-groups.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartEndLabels, ChartLines, ChartPath } from "./chart-lines.js";

/** From a row on the process is another one: its limits are worked out anew. */
export interface ControlChartPhase {
  /** The first row, by its text in the index field. */
  from: string;
  label: string;
}

/** What a chart says of a value that is out of the ordinary. */
export type ControlChartFinding = "above" | "below" | "run" | "trend";

export interface ControlChartFacts {
  /** How many values there are, and how many of them have a signal. */
  count: number;
  signals: number;
  /** The latest limits as the chart writes them. Null while there are none. */
  center: string | null;
  low: string | null;
  high: string | null;
}

export interface ControlChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    "legend" | "legendPlacement" | "hiddenSeries" | "defaultHiddenSeries" | "onHiddenSeriesChange"
  > {
  /** One row for each value, in the order in which they were measured. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  /** The field with the values. */
  valueKey: NumericKey<T>;
  /** Worked out from the values, or limits that you know. Default "auto". */
  limits?: "auto" | ControlLimits | undefined;
  /** Works the limits out from the first so many rows, ten or more, of each phase where there are some. Default from all. */
  baselineRows?: number | undefined;
  /** What a value is: one measurement, the mean of several, or a share from 0 to 1. Default "individual". */
  kind?: ControlKind | undefined;
  /** The field that says how many things each row stands for, for means and shares. */
  countKey?: NumericKey<T> | undefined;
  /** Shades one and two thirds of the way to the limits. Default false. */
  zones?: boolean | undefined;
  /**
   * What is marked: a value beyond a limit, eight or more in a row on one side of the centre, six or more in a row that
   * rise or fall. Default ["outside", "run"].
   */
  signals?: readonly ControlSignal[] | undefined;
  /** Where the process was changed on purpose. */
  phases?: readonly ControlChartPhase[] | undefined;
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** What the values are. Default "Value". */
  valueLabel?: string | undefined;
  /** Default "Upper limit", "Centre" and "Lower limit". */
  limitLabels?: Partial<Record<"high" | "center" | "low", string>> | undefined;
  /** The last column of the hidden table. Default "Signal". */
  signalLabel?: string | undefined;
  /** What the tooltip, the slider and the list of signals say of a value. `limit` is the one it is beyond. */
  signalText?: ((finding: ControlChartFinding, limit: string) => string) | undefined;
  /** Stands below the plot while there are fewer than ten values to work limits out from, or fewer in a phase. */
  fewText?: ((count: number, phase: string | undefined) => string) | undefined;
  /** The summary in words. Default how many values there are, the latest limits, and how many values have a signal. */
  stateText?: ((facts: ControlChartFacts) => string) | undefined;
}

export type ControlChartProps<T extends object = object> = ControlChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<ControlChartOwnProps<object>, "index" | "valueKey" | "countKey" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    valueKey: string;
    countKey?: string | undefined;
    idKey?: never | undefined;
  };

const found: Record<ControlChartFinding, (limit: string) => string> = {
  above: (limit) => `Above the upper limit of ${limit}`,
  below: (limit) => `Below the lower limit of ${limit}`,
  run: () => "Eight or more in a row on one side of the centre",
  trend: () => "Six or more in a row that rise or fall",
};

const fewValues = (count: number, phase: string | undefined) =>
  `Limits need ten values. ${phase ? `${phase}: ` : ""}${count} so far.`;

const describe = ({ count, signals, center, low, high }: ControlChartFacts) =>
  [
    `${count} ${count === 1 ? "value" : "values"}.`,
    ...(center === null ? [] : [`Centre ${center}, limits ${low} and ${high}.`]),
    signals === 0
      ? "None is out of the ordinary."
      : `${signals} out of the ordinary, listed after the chart.`,
  ].join(" ");

/** The places of the limits among the series. The first series is the value. */
const HIGH = 1;
const CENTER = 2;
const LOW = 3;

/** Up to this many values each have a dot. */
const MOST_DOTS = 150;

/** A colour and a shape for each signal. The one that counts most is drawn, larger and with a ring. */
const looks = {
  outside: { shape: "diamond", color: "var(--destructive, oklch(0.58 0.2 27))" },
  run: { shape: "square", color: "var(--warning, oklch(0.75 0.15 75))" },
  trend: { shape: "triangle", color: "var(--warning, oklch(0.75 0.15 75))" },
} as const;

interface Phase {
  label: string | undefined;
  /** Its rows, from the first up to, but without, `to`. */
  from: number;
  to: number;
}

/** Everything that lies behind the values: zones, limits, the centre and where a phase begins. */
function Limits({ phases, zones }: { phases: readonly Phase[]; zones: boolean }) {
  const frame = useChartFrame("ControlChart");
  const { slot, values, order, x, y } = frame;
  const parts = phases.map(({ from, to, label }) => ({
    label,
    rows: order.filter((row) => row >= from && row < to),
  }));
  const placed = parts.filter(({ rows }) => rows.length > 0);
  // A phase ends halfway to the next.
  const borders = placed
    .slice(1)
    .map(({ rows }, i) => (x(rows[0] as number) + x(placed[i]?.rows.at(-1) as number)) / 2);
  const line = (level: (row: number) => number | null) =>
    placed.flatMap(({ rows }, i): (Point | null)[] => {
      const at = (row: number, left = x(row)) => {
        const value = level(row);
        return value === null ? null : { x: left, y: y(value) };
      };
      const [first, last] = [rows[0] as number, rows.at(-1) as number];
      return [
        // A chart of one row has it in the middle, and its limits run from edge to edge.
        ...(i > 0 ? [null, at(first, borders[i - 1])] : x(first) > 0 ? [at(first, 0)] : []),
        ...rows.map((row) => at(row)),
        ...(i < placed.length - 1 ? [at(last, borders[i])] : x(last) < 100 ? [at(last, 100)] : []),
      ];
    });
  const series = (s: number) => line((row) => values[s]?.[row] ?? null);
  /** A part of the way from the centre to a limit. */
  const between = (s: number, part: number) =>
    line((row) => {
      const [center, end] = [values[CENTER]?.[row] ?? null, values[s]?.[row] ?? null];
      return center === null || end === null ? null : center + (end - center) * part;
    });
  return (
    <>
      {zones
        ? [2 / 3, 1 / 3].map((part) => (
            <ChartPath
              key={part}
              points={between(HIGH, part)}
              area={between(LOW, part)}
              curve="step-middle"
              color="color-mix(in oklch, var(--muted-foreground) 50%, transparent)"
              strokeWidth={0}
            />
          ))
        : null}
      {[HIGH, LOW].map((s) => (
        <ChartPath
          key={s}
          points={series(s)}
          curve="step-middle"
          color="color-mix(in oklch, var(--foreground) 55%, transparent)"
          dash="5 4"
          strokeWidth={1.5}
        />
      ))}
      <ChartPath
        points={series(CENTER)}
        curve="step-middle"
        color="color-mix(in oklch, var(--foreground) 35%, transparent)"
        strokeWidth={1}
      />
      {placed.map(({ label }, i) => {
        const left = i > 0 ? (borders[i - 1] as number) : 0;
        const right = borders[i] ?? 100;
        if (!label || right <= 0 || left >= 100) return null;
        const start = Math.max(0, left);
        return (
          <span
            key={left}
            data-slot={`${slot}-phase`}
            aria-hidden="true"
            className={cn(
              "@container absolute inset-y-0 border-foreground/25 forced-colors:border-[CanvasText]",
              left > 0 && "border-s",
            )}
            // The plot isn't mirrored, and the border stands where the phase begins.
            dir="ltr"
            style={{ left: `${round(start)}%`, width: `${round(Math.min(100, right) - start)}%` }}
          >
            <span
              data-slot={`${slot}-phase-label`}
              className="block w-fit max-w-full truncate rounded-xs @max-[2.5rem]:hidden bg-card/85 px-1.5 font-medium text-muted-foreground leading-4 [print-color-adjust:exact]"
            >
              <bdi>{label}</bdi>
            </span>
          </span>
        );
      })}
    </>
  );
}

/** The values with a signal. */
function Signals({ signals }: { signals: readonly (readonly ControlSignal[])[] }) {
  const { slot, values, visible, point } = useChartFrame("ControlChart");
  return visible.map((row) => {
    const signal = signals[row]?.[0];
    const value = values[0]?.[row] ?? null;
    if (!signal || value === null) return null;
    const { shape, color } = looks[signal];
    const at = point(row, value);
    const outside = signal === "outside";
    return (
      <span
        key={row}
        data-slot={`${slot}-signal`}
        data-signal={signal}
        aria-hidden="true"
        className={cn(
          "absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full",
          outside &&
            "size-5 border-[1.5px] border-(--chart-color) forced-colors:border-[CanvasText]",
        )}
        style={{ ...colorOf(color), left: `${round(at.x)}%`, top: `${round(at.y)}%` }}
      >
        <svg
          data-slot={`${slot}-signal-shape`}
          aria-hidden="true"
          viewBox="0 0 10 10"
          className={cn(
            "overflow-visible fill-(--chart-color) forced-colors:fill-[CanvasText]",
            // A warning's yellow is too faint on a light card without an edge.
            outside ? "size-3 stroke-card" : "size-2.5 stroke-foreground/70",
          )}
        >
          <path d={pointShapes[shape]} strokeWidth="1" />
        </svg>
      </span>
    );
  });
}

/** Adds what is said of each row to the tooltip and the slider, after its value. */
function Findings({ texts }: { texts: readonly string[] }) {
  const { contribute } = useChartFrame("ControlChart");
  const id = useId();
  const words = JSON.stringify(texts);
  useEffect(() => {
    const said = JSON.parse(words) as string[];
    contribute(id, { textAt: (row) => said[row] || null });
    return () => contribute(id, null);
  }, [contribute, id, words]);
  return null;
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function ControlChart(
  {
    data,
    index,
    valueKey,
    limits: given = "auto",
    baselineRows,
    kind = "individual",
    countKey,
    zones = false,
    signals: wanted = ["outside", "run"],
    phases: givenPhases = [],
    indexScale = "label",
    timeZone,
    valueLabel = "Value",
    limitLabels,
    signalLabel = "Signal",
    signalText = (finding, limit) => found[finding](limit),
    fewText = fewValues,
    stateText = describe,
    format: givenFormat,
    locale: givenLocale,
    indexLabel,
    noValueLabel = "No data",
    grid,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const values = data.map((row) => readValue(row, valueKey));
  const counts = countKey === undefined ? undefined : data.map((row) => readValue(row, countKey));

  // What the tooltip calls the rows, for the table and the list.
  const fields = data.map((row) => (row as Record<string, IndexScaleRow<IndexScaleKind>>)[index]);
  const axis =
    indexScale === "label"
      ? null
      : placeRows(fields as IndexScaleRow<IndexScaleKind>[], {
          kind: indexScale,
          mode: "point",
          timeZone,
        });
  const rowNames = data.map((row, i) => {
    const at = axis?.values[i] ?? null;
    if (at === null) return labelOf(row, index);
    return indexScale === "time"
      ? formatTime(at, axis?.rowUnit ?? "day", locale, timeZone)
      : valueFormat(locale, { maximumFractionDigits: 6 }).format(at);
  });

  const starts = givenPhases
    .flatMap(({ from, label }) => {
      const row = data.findIndex((one) => labelOf(one, index) === from);
      return row < 0 ? [] : [{ from: row, label }];
    })
    .sort((a, b) => a.from - b.from);
  const phases = [...(starts[0]?.from === 0 ? [] : [{ from: 0, label: undefined }]), ...starts].map(
    ({ from, label }, i, all): Phase => ({ from, label, to: all[i + 1]?.from ?? data.length }),
  );
  /** How many values a phase has that is still without limits. */
  const few: { count: number; label: string | undefined }[] = [];
  const worked = phases.map(({ from, to, label }) => {
    const own = values.slice(from, to);
    const limits =
      given === "auto"
        ? controlLimits(own, { kind, counts: counts?.slice(from, to), baselineRows })
        : own.map(() => given);
    if (own.some((value) => value !== null) && limits.every((one) => one === null)) {
      // Those that limits can come from: without its count a mean or a share says nothing.
      const usable = own
        .slice(0, baselineRows)
        .filter(
          (value, i) =>
            value !== null && (kind === "individual" || !counts || (counts[from + i] ?? 0) > 0),
        );
      few.push({ count: usable.length, label });
    }
    // Each phase by itself: a row of eight doesn't go on past a repair.
    return { limits, signals: controlSignals(own, limits, wanted) };
  });
  const limits = worked.flatMap((phase) => phase.limits);
  const signals = worked.flatMap((phase) => phase.signals);

  const base = givenFormat ?? (kind === "share" ? { style: "percent" as const } : undefined);
  const numeric = values.filter((value) => value !== null);
  const measured = measuredOptions(numeric, locale, base);
  // A share of 1.8% isn't one of 2%.
  const format =
    measured && !givenFormat
      ? { ...measured, maximumFractionDigits: Math.max(1, measured.maximumFractionDigits ?? 1) }
      : measured;
  const numbers = measuredFormat(numeric, locale, format);
  const write = (value: number | null | undefined) =>
    typeof value === "number" ? numbers.format(value) : noValueLabel;
  const names = { high: "Upper limit", center: "Centre", low: "Lower limit", ...limitLabels };
  const textAt = (row: number) =>
    (signals[row] ?? [])
      .map((signal) => {
        const { low = 0, high = 0 } = limits[row] ?? {};
        const above = (values[row] ?? 0) > high;
        return signal === "outside"
          ? signalText(above ? "above" : "below", write(above ? high : low))
          : signalText(signal, "");
      })
      .join(", ");
  const marked = signals.flatMap((list, row) => (list.length > 0 ? [row] : []));
  const lists = [
    values,
    ...(["high", "center", "low"] as const).map((end) => limits.map((one) => one?.[end] ?? null)),
  ];
  const known = limits.filter((one) => one !== null);
  const latest = known.at(-1);
  // Where each row has limits of its own, the numbers at the end are only those of the last.
  const uneven = counts !== undefined && given === "auto" && kind !== "individual";
  const line = "var(--muted-foreground)";
  const words = [
    stateText({
      count: numeric.length,
      signals: marked.length,
      center: latest ? write(latest.center) : null,
      low: latest ? write(latest.low) : null,
      high: latest ? write(latest.high) : null,
    }),
    ...few.map(({ count, label }) => fewText(count, label)),
  ];

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="control-chart"
      data={data}
      index={index as never}
      indexScale={indexScale}
      timeZone={timeZone}
      series={
        [
          { key: valueKey, label: valueLabel, color: line },
          { key: "control high", label: names.high, color: line, muted: true },
          { key: "control center", label: names.center, color: line, muted: true },
          { key: "control low", label: names.low, color: line, muted: true },
        ] as never
      }
      values={lists}
      baseline="data"
      min={kind === "share" && known.some(({ low }) => low === 0) ? 0 : undefined}
      format={format}
      locale={givenLocale}
      indexLabel={indexLabel ?? index}
      noValueLabel={noValueLabel}
      legend={false}
      grid={{ lines: "none", ...grid }}
      gutters={latest && { end: [latest.high, latest.center, latest.low].map(write) }}
      details={(row) => {
        const entry = (key: string, label: string, s: number) => {
          const value = lists[s]?.[row] ?? null;
          return { key, label, value, text: write(value) };
        };
        return [
          entry("value", valueLabel, 0),
          ...(uneven && limits[row]
            ? [entry("high", names.high, HIGH), entry("low", names.low, LOW)]
            : []),
        ];
      }}
      summaryText={words.join(" ")}
      table={{
        head: [indexLabel ?? index, valueLabel, names.low, names.center, names.high, signalLabel],
        rows: data.map((_, i) => ({
          header: rowNames[i] ?? "",
          cells: [...[0, LOW, CENTER, HIGH].map((s) => write(lists[s]?.[i])), textAt(i)],
        })),
      }}
    >
      <ChartPlot>
        <Limits phases={phases} zones={zones} />
        <ChartLines
          keys={[valueKey]} // Of many values the dots alone would be a solid block.
          points={data.length > MOST_DOTS ? "none" : "all"}
          strokeWidth={1.5}
        />
        <Signals signals={signals} />
      </ChartPlot>
      <ChartEndLabels
        // Values without any difference have three limits in one.
        keys={
          latest && latest.high === latest.low
            ? ["control center"]
            : ["control high", "control center", "control low"]
        }
        labelText={(s, row) => write(lists[s]?.[row])}
      />
      <Findings texts={data.map((_, row) => textAt(row))} />
      {few.map(({ count, label }) => (
        <p
          key={label ?? ""}
          data-slot="control-chart-few"
          // The summary says it, too.
          aria-hidden="true"
          className="wrap-anywhere mt-2 text-muted-foreground"
        >
          {fewText(count, label)}
        </p>
      ))}
      {marked.length > 0 ? (
        <div data-slot="control-chart-findings" className="relative">
          <ul data-slot="control-chart-findings-list" className="sr-only">
            {marked.map((row) => (
              <li key={row}>{`${rowNames[row]}: ${write(values[row])}, ${textAt(row)}`}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {children}
    </ChartFrame>
  );
});

/** A process against its usual limits, with what is out of the ordinary marked and named. */
export const ControlChart = Chart as unknown as <T extends object>(
  props: ControlChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
