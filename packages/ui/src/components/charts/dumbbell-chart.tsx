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
  type ChartGivenDetail,
  type ChartSeriesView,
  shownSeries,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { pointShapes, toneStyle } from "../../lib/chart-marks.js";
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
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartLegend, ChartSwatch } from "./chart-legend.js";

// Physical sides: ml-[calc(var(--chart-gutter)*-1)] mr-[calc((var(--chart-gutter-end)+var(--chart-names-end))*-1)]. A plot runs from left to right on every page, and so do the names over its first row.

export interface DumbbellChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row for each line of dots. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T>;
  /** The number fields whose dots a row joins, two to four. */
  series: readonly ChartSeries<NumericKey<T>>[];
  /** An arrow from the first series to the last, for a change. Default false. */
  direction?: boolean | undefined;
  /** By the first or the last series, or by the change, largest first and missing values last. Default "none". */
  sort?: "none" | "first" | "last" | "gap" | undefined;
  /** The numbers outside the outer dots, or the change from first to last. Default "none". */
  labels?: "none" | "values" | "gap" | undefined;
  /** Whether more is good, which gives the joining line its colour. Default "none". */
  goodWhen?: "up" | "down" | "none" | undefined;
  /** Writes the names over the dots of the first row, instead of a legend. Default true. */
  headLabels?: boolean | undefined;
  /** What the last value less the first is, for tooltip, slider and table. Default "Change". */
  changeLabel?: string | undefined;
  /** "horizontal" has the rows below each other, and is as high as they need. Default "horizontal". */
  orientation?: "horizontal" | "vertical" | undefined;
  /** Whether the value axis fits the data or always has zero. Default "data". */
  baseline?: "data" | "zero" | undefined;
}

export type DumbbellChartProps<T extends object = object> = DumbbellChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<DumbbellChartOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly ChartSeries[];
    idKey?: string | undefined;
  };

/** In rem, a row of dots. */
const rowHeights = { sm: 1.5, md: 1.75, lg: 2.25 } as const;
/** The air for a number beyond the outer dots of a column, as a share of the values' reach. */
const airs = { sm: 0.25, md: 0.14, lg: 0.08 } as const;
/** The box of a dot in px. Its shape fills four fifths of it. */
const BOX = 15;
/** From the middle of a dot to the number beside it. */
const CLEAR = 13;

/** What the marks have to know beside the frame. */
interface Look {
  direction: boolean;
  labels: NonNullable<ErasedProps["labels"]>;
  goodWhen: NonNullable<ErasedProps["goodWhen"]>;
  writeChange: (change: number) => string;
}

interface Dot {
  item: ChartSeriesView;
  value: number;
  /** In percent of the value axis. */
  at: number;
}

const percent = (n: number) => `${round(n)}%`;

/** The last of a row's values less the first. Null where one of those two is missing. */
function changeOf(values: readonly (number | null | undefined)[]): number | null {
  const [first] = values;
  const last = values[values.length - 1];
  return values.length < 2 || first == null || last == null ? null : last - first;
}

/** A row's dots with the line behind them. */
function Dumbbell({
  row,
  dots,
  change,
  look,
}: {
  row: number;
  dots: readonly Dot[];
  change: number | null;
  look: Look;
}) {
  const { slot, orientation, band, x, formatValue } = useChartFrame("DumbbellChart");
  const [first] = dots;
  const last = dots[dots.length - 1];
  if (!first || !last) return null;
  const level = orientation === "horizontal";
  const [along, length, across, thick] = level
    ? (["left", "width", "top", "height"] as const)
    : (["top", "height", "left", "width"] as const);
  const unit = level ? "cqi" : "cqb";
  const middle = percent(x(row));
  const [low, ...others] = [...dots].sort((a, b) => a.at - b.at) as [Dot, ...Dot[]];
  const high = others[others.length - 1] ?? low;
  // The widest stretch of the line without a dot, which has room for the change.
  let [free, centre] = [0, low.at];
  others.forEach(({ at }, i) => {
    const before = (others[i - 1] ?? low).at;
    if (at - before > free) [free, centre] = [at - before, (at + before) / 2];
  });
  const gap = `${round(free)}${unit}`;

  const better = look.goodWhen === "none" || !change ? null : change > 0;
  const tone =
    better === null ? null : toneStyle(better === (look.goodWhen === "up") ? "up" : "down").color;
  // "up" is more, which in a column lies higher: at a smaller distance from the top.
  const onwards = last.at >= first.at;
  // Without the first or the last value nobody knows which way it went.
  const arrow = look.direction && change !== null;
  const wedge = arrow && dots.length === 2;
  // Which way the arrow looks, as the place of its point in the polygons below.
  const cut = (narrow: number, blunt: number) => {
    const corners = [
      [0, 50 - blunt],
      [100, 50 - narrow],
      [100, 50 + narrow],
      [0, 50 + blunt],
    ].map(([a = 0, b = 0]) => {
      const run = onwards ? a : 100 - a;
      return level ? `${run}% ${b}%` : `${b}% ${run}%`;
    });
    return `polygon(${corners.join(",")})`;
  };

  /** A number that is there only where `room` has space for it. */
  const text = (name: string, content: string, at: number, side: -1 | 0 | 1, room: string) => {
    const shift = side === 0 ? "-50%" : side < 0 ? `calc(-100% - ${CLEAR}px)` : `${CLEAR}px`;
    return (
      <span
        key={`${name}${side}`}
        data-slot={`${slot}-${name}`}
        className={cn(
          "absolute overflow-hidden whitespace-nowrap font-medium text-foreground tabular-nums leading-4 [text-shadow:0_0_2px_var(--card),0_0_2px_var(--card)]",
          side === 0 && "rounded-sm bg-card [print-color-adjust:exact]",
        )}
        style={{
          [along]: percent(at),
          [across]: middle,
          translate: level ? `${shift} -50%` : `-50% ${shift}`,
          maxWidth: `clamp(0px, (${room}) * 9999, 20rem)`,
        }}
        suppressHydrationWarning
      >
        <bdi
          data-slot={`${slot}-text`}
          className={side === 0 ? "px-1" : undefined}
          suppressHydrationWarning
        >
          {content}
        </bdi>
      </span>
    );
  };
  const wide = (content: string) => `${longestText([content]) + 0.5}ch`;
  const outside = (dot: Dot, side: -1 | 1) => {
    const content = formatValue(dot.value, dot.item.index);
    const room = level
      ? // At the end the frame keeps a gutter for it. On the other side are the names of the rows.
        side > 0
        ? "1px"
        : `${round(dot.at)}cqi - ${CLEAR - 8}px - ${wide(content)}`
      : `${round(band)}cqi - ${wide(content)}`;
    return text("value", content, dot.at, side, room);
  };
  const changed = look.labels === "gap" && change !== null ? look.writeChange(change) : null;
  const needed = changed ? (level ? `${wide(changed)} + 48px` : "56px") : "0px";
  // Up is the start of a column, so there the number goes over the dots.
  const beyond = level ? high : low;

  return (
    <>
      {dots.length > 1 ? (
        <span
          data-slot={`${slot}-line`}
          className={cn(
            "absolute [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
            tone
              ? "bg-[color-mix(in_oklab,var(--chart-color)_45%,transparent)]"
              : wedge
                ? "bg-foreground/25"
                : "bg-foreground/14",
            !wedge && "rounded-full",
          )}
          style={{
            ...(tone ? colorOf(tone) : {}),
            [along]: percent(low.at),
            [length]: percent(high.at - low.at),
            [across]: middle,
            [thick]: wedge ? 8 : 4,
            translate: level ? "0 -50%" : "-50% 0",
            // Wide where it comes from and narrow where it goes.
            clipPath: wedge ? cut(12, 50) : undefined,
          }}
        />
      ) : null}
      {arrow ? (
        <span
          data-slot={`${slot}-head`}
          data-towards={level ? (onwards ? "right" : "left") : onwards ? "down" : "up"}
          className={cn(
            "absolute [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
            tone ? "bg-(--chart-color)" : "bg-muted-foreground",
          )}
          style={{
            ...(tone ? colorOf(tone) : {}),
            [along]: percent(last.at),
            [across]: middle,
            [thick]: 12,
            // None between dots that nearly touch.
            [length]: `clamp(0px, (${round(Math.abs(last.at - first.at))}${unit} - 24px) * 9999, 9px)`,
            translate: ((shift) => (level ? `${shift} -50%` : `-50% ${shift}`))(
              onwards ? `calc(-100% - ${BOX / 2}px)` : `${BOX / 2}px`,
            ),
            clipPath: cut(0, 50),
          }}
        />
      ) : null}
      {dots.map(({ item, at }, i) => {
        // One with others on it grows, and shows as a ring around them.
        const more = dots
          .slice(i + 1)
          .map((other) => ` + clamp(0px, 12px - ${round(Math.abs(other.at - at))}${unit}, 8px)`);
        const size = `calc(${BOX}px${more.join("")})`;
        return (
          <svg
            key={item.key}
            aria-hidden="true"
            data-slot={`${slot}-dot`}
            data-series={item.key}
            viewBox="0 0 10 10"
            className={cn(
              "absolute -translate-x-1/2 -translate-y-1/2 overflow-visible fill-(--chart-color) stroke-card [paint-order:stroke] forced-colors:fill-[CanvasText] forced-colors:stroke-[Canvas]",
              item.dimmed && "opacity-20",
            )}
            style={
              {
                ...colorOf(item.color),
                [along]: percent(at),
                [across]: middle,
                width: size,
                height: size,
              } as CSSProperties
            }
          >
            <path
              data-slot={`${slot}-shape`}
              d={pointShapes[item.shape]}
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        );
      })}
      {look.labels === "values" ? (
        <>
          {outside(high, 1)}
          {dots.length > 1 ? outside(low, -1) : null}
        </>
      ) : null}
      {changed ? (
        <>
          {text("gap", changed, centre, 0, `${gap} - (${needed})`)}
          {/* The one or the other: this one goes when the line has room for it. */}
          {text(
            "gap",
            changed,
            beyond.at,
            level ? 1 : -1,
            level
              ? `${needed} - ${gap}`
              : `min(${needed} - ${gap}, ${round(band)}cqi - ${wide(changed)})`,
          )}
        </>
      ) : null}
    </>
  );
}

/** The dots that a row shows, in the order of the series. */
const dotsOf = (
  shown: readonly ChartSeriesView[],
  values: readonly (readonly (number | null)[])[],
  row: number,
  place: (item: number, value: number) => number | null | undefined,
): Dot[] =>
  shown.flatMap((item, i) => {
    const value = values[item.index]?.[row] ?? null;
    const at = value === null ? null : (place(i, value) ?? null);
    return value === null || at === null ? [] : [{ item, value, at }];
  });

/** The row one is on: a halo under each of its dots. */
function Active({ look }: { look: Look }) {
  const frame = useChartFrame("DumbbellChart");
  const { row } = useChartActive("DumbbellChart");
  if (row === null) return null;
  const { slot, orientation, values, x, y } = frame;
  const level = orientation === "horizontal";
  const shown = shownSeries(frame, undefined, slot);
  const dots = dotsOf(shown, values, row, (_, value) => y(value));
  return (
    <div data-slot={`${slot}-active`} className="absolute inset-0 print:hidden">
      {dots.map(({ item, at }) => (
        <span
          key={item.key}
          data-slot={`${slot}-halo`}
          className="absolute size-[calc(1.75rem_+_0.25rem_*_var(--glow-dark,0))] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[color-mix(in_oklch,var(--chart-color)_20%,transparent)] forced-colors:border-2 forced-colors:border-[CanvasText]"
          style={{
            ...colorOf(item.color),
            [level ? "left" : "top"]: percent(at),
            [level ? "top" : "left"]: percent(x(row)),
          }}
        />
      ))}
      <Dumbbell
        row={row}
        dots={dots}
        change={changeOf(shown.map(({ index }) => values[index]?.[row]))}
        look={look}
      />
    </div>
  );
}

function Dumbbells(look: Look) {
  const frame = useChartFrame("DumbbellChart");
  const { slot, orientation, visible, ids, values, x, y, noValueLabel } = frame;
  const shown = shownSeries(frame, undefined, slot);
  const { values: drawn, reveal } = useChartMotion(
    shown.map((item) =>
      visible.map((row) => {
        const value = values[item.index]?.[row] ?? null;
        return value === null ? null : y(value);
      }),
    ),
    {
      ref: frame.plotRef,
      series: shown.map(({ key }) => key),
      keys: visible.map((row) => ids[row] as string),
      animate: frame.animate,
    },
  );
  return (
    <div
      data-slot={`${slot}-rows`}
      aria-hidden="true"
      className="absolute inset-0 [container-type:size]"
    >
      {visible.map((row, i) => {
        const dots = dotsOf(shown, values, row, (s) => drawn[s]?.[i]);
        if (dots.length === 0) {
          return orientation === "horizontal" && shown.length > 0 ? (
            <span
              key={row}
              data-slot={`${slot}-missing`}
              className="absolute inset-x-0 -translate-y-1/2 text-center text-muted-foreground"
              style={{ top: percent(x(row)) }}
            >
              {noValueLabel}
            </span>
          ) : null;
        }
        // The dots come apart from the middle of their row.
        const middle = dots.reduce((sum, { at }) => sum + at, 0) / dots.length;
        const now = dots.map((dot) => ({ ...dot, at: middle + (dot.at - middle) * reveal }));
        const change = changeOf(shown.map(({ index }) => values[index]?.[row]));
        return <Dumbbell key={row} row={row} dots={now} change={change} look={look} />;
      })}
      <Active look={look} />
    </div>
  );
}

/** The names over the dots of the first row, moved on where those are close. Without room for them it is a legend. */
function Heads({ legendLabel }: { legendLabel: string | undefined }) {
  const frame = useChartFrame("DumbbellChart");
  const { slot, series, hidden, visible, values, y } = frame;
  const [row] = visible;
  if (row === undefined) return null;
  const shown = shownSeries(frame, undefined, slot);
  const dots = dotsOf(shown, values, row, (_, value) => y(value)).sort((a, b) => a.at - b.at);
  const [first] = dots;
  const whole = first !== undefined && dots.length === shown.length;
  const plot =
    "(100cqi - var(--chart-gutter) - var(--chart-gutter-end) - var(--chart-names-end)) / 100";
  // From the gutter for the rows' names to the end of the one for the numbers.
  const across =
    "mr-[calc((var(--chart-gutter-end)+var(--chart-names-end))*-1)] ml-[calc(var(--chart-gutter)*-1)] min-w-0 [grid-area:above]";
  // When they don't all fit, each has its share of the row, by its letters.
  const lengths = dots.map(({ item }) => longestText([item.label]) + 2);
  const letters = lengths.reduce((sum, length) => sum + length, 0);
  return (
    <>
      <ChartLegend
        series={series}
        swatch="point"
        hidden={hidden}
        label={legendLabel}
        className={cn(across, whole && "@xs:[display:none]")}
      />
      {whole ? (
        <div
          data-slot={`${slot}-heads`}
          aria-hidden="true"
          dir="ltr"
          className={cn(across, "[display:none] @xs:flex")}
        >
          {/* Half a shape less, so that each shape stands over its dot, with its name after it. */}
          <span
            data-slot={`${slot}-head-space`}
            style={{
              flexBasis: `calc(${plot} * ${round(first.at)} + var(--chart-gutter) - 0.3125rem)`,
            }}
          />
          {dots.map(({ item, at }, i) => {
            const next = dots[i + 1];
            return (
              // As wide as the way to the next dot, and never narrower than its name, which then moves the next one on.
              <span
                key={item.key}
                data-slot={`${slot}-head-label`}
                data-series={item.key}
                className={cn(
                  "flex items-center gap-1.5 text-foreground leading-4",
                  next && "pe-3",
                )}
                style={{
                  flexBasis: next ? `calc(${plot} * ${round(next.at - at)})` : undefined,
                  // The room between names goes before the one in front of them.
                  flexShrink: 99,
                }}
              >
                <ChartSwatch swatch="point" index={item.index} color={item.color} />
                <span
                  data-slot={`${slot}-head-text`}
                  dir="auto"
                  className="truncate"
                  style={{
                    maxWidth: `calc(${round(((lengths[i] ?? 0) / letters) * 100)}cqi - 1.75rem)`,
                  }}
                >
                  {item.label}
                </span>
              </span>
            );
          })}
        </div>
      ) : null}
    </>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function DumbbellChart(
  {
    data,
    index,
    series,
    direction = false,
    sort = "none",
    labels = "none",
    goodWhen = "none",
    headLabels = true,
    changeLabel = "Change",
    orientation = "horizontal",
    baseline = "data",
    legend,
    text,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const { size = "md", format, idKey, indexLabel = index, noValueLabel = "No data" } = props;
  const locale = useFormatLocale(props.locale);
  const level = orientation === "horizontal";

  const listed = data.map((row, place) => {
    const values = series.map(({ key }) => readValue(row, key));
    const change = changeOf(values);
    const by = { none: null, first: values[0], last: values[values.length - 1], gap: change }[sort];
    return { row, place, values, change, by: by ?? Number.NEGATIVE_INFINITY };
  });
  // The larger first, those without a value last, and equal ones as they came.
  if (sort !== "none") {
    listed.sort((a, b) => (a.by === b.by ? a.place - b.place : b.by > a.by ? 1 : -1));
  }
  const rows = listed.map(({ row }) => row);
  const values = series.map((_, s) => listed.map((entry) => entry.values[s] ?? null));

  const number = exactFormat(values.flat(), locale, format);
  const signed = exactFormat(
    listed.map(({ change }) => change),
    locale,
    { ...format, signDisplay: "exceptZero" },
  );
  const write = (value: number | null | undefined) =>
    value === null || value === undefined ? noValueLabel : number.format(value);

  // Room for the numbers beyond the outer dots: in a gutter at the right, and on the axis everywhere else.
  const known = values.flat().filter((value): value is number => value !== null);
  const texts =
    labels === "gap"
      ? listed.map(({ change }) => (change === null ? "" : signed.format(change)))
      : known.map(write);
  const longest = labels === "none" ? 0 : longestText(texts);
  const reach: number[] = [];
  if (longest > 0 && known.length > 0) {
    const [low, high] = [Math.min(...known), Math.max(...known)];
    const air = (high - low) * (level ? 0.1 + longest * 0.035 : airs[size]);
    if (!level) reach.push(high + air);
    // An axis of nothing but positive numbers doesn't go below zero for it.
    if (labels === "values") reach.push(low < 0 ? low - air : Math.max(0, low - air));
  }

  // Names over the dots are the legend, unless the caller asks for one, or rows stand side by side.
  const heads = headLabels && level && legend === undefined && series.length > 1;

  const details = (row: number, shown: readonly number[]): ChartGivenDetail[] => {
    const change = changeOf(shown.map((s) => values[s]?.[row]));
    return [
      ...shown.map((s) => ({
        key: series[s]?.key ?? "",
        label: series[s]?.label ?? "",
        value: values[s]?.[row] ?? null,
        text: write(values[s]?.[row]),
        series: s,
      })),
      ...(change === null
        ? []
        : [{ key: "change", label: changeLabel, value: change, text: signed.format(change) }]),
    ];
  };

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="dumbbell-chart"
      data={rows}
      index={index as never}
      idKey={idKey as never}
      series={series as never}
      mode="band"
      swatch="point"
      orientation={orientation}
      baseline={baseline}
      rowHeight={rowHeights[size]}
      gutters={level ? { end: Math.max(1, longest) } : undefined}
      reach={reach}
      legend={heads ? false : legend}
      activeDots={false}
      details={details}
      text={{
        // Rows in a comparison have no first and no last.
        change: "{series}: highest {highest} at {highestAt}, lowest {lowest} at {lowestAt}.",
        ...text,
      }}
      table={{
        head: [indexLabel, ...series.map(({ label }) => label), changeLabel],
        rows: listed.map(({ row, values: own, change }) => ({
          header: labelOf(row, index),
          cells: [...own.map(write), change === null ? noValueLabel : signed.format(change)],
        })),
      }}
    >
      {heads ? <Heads legendLabel={text?.legend} /> : null}
      <ChartPlot>
        <Dumbbells
          direction={direction}
          labels={labels}
          goodWhen={goodWhen}
          writeChange={signed.format}
        />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** Two or more dots joined in each row, to show a gap or a change between them. */
export const DumbbellChart = Chart as unknown as <T extends object>(
  props: DumbbellChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
