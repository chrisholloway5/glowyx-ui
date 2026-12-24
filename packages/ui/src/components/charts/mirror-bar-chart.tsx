"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import {
  ChartContext,
  type ChartFrameView,
  type ChartSeriesView,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { longestText } from "../../lib/chart-axis-math.js";
import {
  type ChartSeries,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import { annotationReach } from "./chart-annotations.js";
import { ChartGrid, type ChartGridProps, ChartValueAxis } from "./chart-axis.js";
import { ChartBarLabel, ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartSwatch } from "./chart-legend.js";

/** One side: the number field it reads, its name, and an optional colour. */
export type MirrorBarChartSide<K extends string = string> = ChartSeries<K>;

export interface MirrorBarChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    | "legend"
    | "legendPlacement"
    | "hiddenSeries"
    | "defaultHiddenSeries"
    | "onHiddenSeriesChange"
    | "guide"
  > {
  /** One row for each pair of bars. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T>;
  /**
   * The two sides, both as positive numbers: the first goes to the left, or up, and the second to the right, or down. A
   * number below zero counts as missing.
   */
  sides: readonly [MirrorBarChartSide<NumericKey<T>>, MirrorBarChartSide<NumericKey<T>>];
  /** Rows below each other, or side by side with one side up and one down. Default "horizontal". */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Where the names of the rows stand in a horizontal chart: between the two sides, or before both. A chart under 24rem
   * has its middle names above their bars, unless they are `joined`. Default "middle".
   */
  names?: "middle" | "start" | undefined;
  /** The numbers as they are, or each as its part of all rows and both sides. Default "value". */
  measure?: "value" | "percent" | undefined;
  /** Two more fields, drawn as outlines over the bars in the same scale, such as an earlier year. */
  compare?: { sides: readonly [NumericKey<T>, NumericKey<T>]; label: string } | undefined;
  /** Writes the values at the ends of the bars. Default "none". */
  labels?: "none" | "values" | undefined;
  /** Leaves no gap between the rows, for age groups. Default false. */
  joined?: boolean | undefined;
  /** "reversed" starts with the last row, for ages with the youngest below. Default "given". */
  order?: "given" | "reversed" | undefined;
}

export type MirrorBarChartProps<T extends object = object> = MirrorBarChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<MirrorBarChartOwnProps<object>, "index" | "sides" | "compare" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    sides: readonly [MirrorBarChartSide, MirrorBarChartSide];
    compare?: { sides: readonly [string, string]; label: string } | undefined;
    idKey?: never | undefined;
  };

const slot = "mirror-bar-chart";
const percentFormat = { style: "percent", maximumFractionDigits: 1 } as const;
/** The height of a row in rem: with the name between the sides, or in a narrow chart above them, and in a pyramid. */
const rowHeights = { sm: 2, md: 2.5, lg: 3 } as const;
const startHeights = { sm: 1.5, md: 2.25, lg: 3 } as const;
const joinedHeights = { sm: 1, md: 1.25, lg: 1.5 } as const;
/** Above this many joined rows they share this height, and every fifth has its name. */
const MANY = 40;
const mostHeight = { sm: 20, md: 30, lg: 40 } as const;

/** The boxes of the two sides. Between them is the column of the names, whose width the class of a parent says. */
const halves: readonly CSSProperties[] = [
  { left: 0, right: "calc(50% + var(--chart-middle, 0px) / 2)" },
  { left: "calc(50% + var(--chart-middle, 0px) / 2)", right: 0 },
];

/** The chart as the parts in one half see it: its own part of the value axis, from edge to edge. */
function halfOf(frame: ChartFrameView, side: number): ChartFrameView {
  const spread = (place: number) => (place - side * 50) * 2;
  return {
    ...frame,
    y: (value, axis) => spread(frame.y(value, axis)),
    ticks: frame.ticks.flatMap((tick) => {
      const place = spread(tick.place);
      return place > -1e-6 && place < 100 + 1e-6 ? [{ ...tick, place }] : [];
    }),
  };
}

/** The series of one side: its bars, and what they are compared with. */
const shownOf = (frame: ChartFrameView, side: number) =>
  frame.series.filter(({ hidden, index }) => !hidden && index % 2 === side);

function Halves({
  frame,
  className,
  children,
}: {
  frame: ChartFrameView;
  className?: string | undefined;
  children: (side: number, half: ChartFrameView) => ReactNode;
}) {
  const boxes = halves.map((style, side) => {
    const half = halfOf(frame, side);
    return (
      <div
        // biome-ignore lint/suspicious/noArrayIndexKey: there are two, and each keeps its side
        key={side}
        data-slot={`${slot}-half`}
        // A container, as the bars count in its width whether a number fits into them.
        className={cn("@container absolute inset-y-0", className)}
        style={style}
      >
        <ChartContext.Provider value={half}>{children(side, half)}</ChartContext.Provider>
      </div>
    );
  });
  return <>{boxes}</>;
}

/** The bars of the sides, and over them the outlines of what they are compared with. */
function Bars({
  keys,
  joined,
  labels,
}: {
  keys: readonly ChartSeriesView[];
  joined: boolean;
  labels: boolean;
}) {
  const sides = keys.filter(({ index }) => index < 2).map(({ key }) => key);
  const others = keys.filter(({ index }) => index > 1).map(({ key }) => key);
  const barSize = joined ? "full" : "auto";
  return (
    <>
      <ChartBars
        keys={sides}
        layout="overlaid"
        barSize={barSize}
        labels={labels ? "auto" : "none"}
      />
      {others.length > 0 ? (
        <div
          data-slot={`${slot}-compare`}
          className="absolute inset-0 **:data-[slot=mirror-bar-chart-bar]:border-[1.5px]! **:data-[slot=mirror-bar-chart-bar]:border-foreground/60! **:data-[slot=mirror-bar-chart-bar]:bg-none! **:data-[slot=mirror-bar-chart-bar]:bg-transparent! forced-colors:**:data-[slot=mirror-bar-chart-bar]:border-[Highlight]!"
        >
          <ChartBars keys={others} layout="overlaid" barSize={barSize} />
        </div>
      ) : null}
    </>
  );
}

/** The plot of a horizontal chart with its names between the sides: two halves, each with the axis of its own. */
function MiddlePlot({
  grid,
  hiddenAxis,
  named,
  joined,
  labels,
  room,
}: {
  grid: ChartGridProps;
  hiddenAxis: boolean;
  /** The rows whose names show. */
  named: ReadonlySet<number>;
  joined: boolean;
  labels: boolean;
  room: Room;
}) {
  const frame = useChartFrame("MirrorBarChart");
  const lines = grid.lines === "index" || grid.lines === "none" ? "none" : "value";
  return (
    <>
      <ChartContext.Provider
        // The halves have the lines and the numbers of the value axis.
        value={{ ...frame, ticks: [] }}
      >
        <ChartPlot>
          <div
            data-slot={`${slot}-sides`}
            className={cn("@container/sides absolute inset-0", room.className)}
            style={room.style}
          >
            <Halves
              frame={frame}
              className={cn(
                // In a narrow chart the names stand above their bars.
                !joined &&
                  "@max-sm/sides:**:data-[slot=mirror-bar-chart-group]:pt-4 @max-sm/sides:**:data-[slot=mirror-bar-chart-bar-label]:mt-2",
              )}
            >
              {(side) => (
                <>
                  <ChartGrid lines={lines} dashed={grid.dashed} />
                  <Bars keys={shownOf(frame, side)} joined={joined} labels={labels} />
                </>
              )}
            </Halves>
            {frame.visible.map((row) => {
              if (!named.has(row)) return null;
              const { from, to } = frame.extent(row);
              return (
                <span
                  key={row}
                  data-slot={`${slot}-name`}
                  aria-hidden="true"
                  dir="auto"
                  className={cn(
                    "absolute inset-x-0 mx-auto text-center text-muted-foreground leading-4",
                    joined
                      ? "top-(--chart-at) max-w-(--chart-middle) -translate-y-1/2 truncate"
                      : // Its ground keeps the line of zero off the text.
                        "wrap-anywhere w-fit bg-card/85 px-1 top-[calc(var(--chart-from)+var(--chart-band)*0.08)] line-clamp-1 @sm:top-(--chart-at) @sm:line-clamp-2 @sm:max-w-(--chart-middle) @sm:-translate-y-1/2",
                  )}
                  style={
                    {
                      "--chart-from": `${round(from)}%`,
                      "--chart-band": `${round(to - from)}%`,
                      "--chart-at": `${round((from + to) / 2)}%`,
                    } as CSSProperties
                  }
                >
                  {frame.rows[row]}
                </span>
              );
            })}
          </div>
        </ChartPlot>
      </ChartContext.Provider>
      {hiddenAxis ? null : <SidesAxis room={room} />}
    </>
  );
}

/**
 * The numbers of a horizontal chart, counted from zero to both sides, so that zero always has its number and both sides
 * have the same ones. It stands beside the plot, which cuts what lies below it while a part of the rows shows.
 */
function SidesAxis({ room }: { room: Room }) {
  const frame = useChartFrame("MirrorBarChart");
  return (
    <div
      data-slot={`${slot}-axes`}
      aria-hidden="true"
      className="@container pointer-events-none relative mt-2 min-h-0 [grid-area:plot]"
    >
      <div
        data-slot={`${slot}-axes-inner`}
        className={cn("absolute inset-0", room.className)}
        style={room.style}
      >
        <Halves frame={frame}>
          {(side, half) => {
            // An axis fits its labels from the last one back, so the right one is made as its mirror image.
            const ticks = half.ticks
              .map((tick) => ({ ...tick, place: 100 - tick.place }))
              .reverse();
            return (
              <div
                data-slot={`${slot}-axis-side`}
                className={cn(
                  "absolute inset-0",
                  // Without a column between them the two zeros are one, in the middle.
                  side === 0
                    ? "**:data-label:last:opacity-[calc(1-var(--chart-seam))]"
                    : "-scale-x-100 **:data-label:-scale-x-100 **:data-label:last:[transform:translateX(calc(var(--chart-seam)*-50%))]",
                )}
              >
                <ChartContext.Provider
                  value={{ ...half, slot: `${slot}-side`, ticks: side === 0 ? half.ticks : ticks }}
                >
                  <ChartValueAxis />
                </ChartContext.Provider>
              </div>
            );
          }}
        </Halves>
      </div>
    </div>
  );
}

/** How wide the column between the sides is: the class puts it to nothing in a narrow chart. */
interface Room {
  className: string;
  style: CSSProperties;
}

/** The names of the sides, each over its half, or in a row where the sides lie above each other. */
function SideNames({
  sides,
  compare,
  room,
}: {
  sides: readonly MirrorBarChartSide[];
  compare: string | undefined;
  /** For a horizontal chart. */
  room: Room | undefined;
}) {
  const names = sides.map(({ key, label, color }, side) => (
    <span
      key={key}
      data-slot={`${slot}-side`}
      className={cn(
        "flex min-w-0 items-center gap-1.5 font-medium",
        room && "flex-1 justify-center px-1",
      )}
    >
      <ChartSwatch swatch="bar" index={side} color={color} />
      <span data-slot={`${slot}-side-label`} dir="auto" className="wrap-anywhere min-w-0">
        {label}
      </span>
    </span>
  ));
  const other =
    compare === undefined ? null : (
      <span
        data-slot={`${slot}-compare-name`}
        className="flex min-w-0 items-center gap-1.5 text-muted-foreground"
      >
        <span
          data-slot={`${slot}-compare-swatch`}
          className="size-2.5 shrink-0 rounded-[calc(var(--radius)/4)] border-[1.5px] border-foreground/60 forced-colors:border-[Highlight]"
        />
        <span data-slot={`${slot}-compare-label`} dir="auto" className="wrap-anywhere min-w-0">
          {compare}
        </span>
      </span>
    );
  return (
    <div
      data-slot={`${slot}-sides-names`}
      // The slider and the table name both sides with every value.
      aria-hidden="true"
      // The sides stay where they are on every page.
      dir="ltr"
      className="@container relative [grid-area:above]"
    >
      {room ? (
        <div
          data-slot={`${slot}-sides-row`}
          className={cn("flex flex-col items-center gap-1", room.className)}
          style={room.style}
        >
          <div
            data-slot={`${slot}-sides-line`}
            className="flex w-full items-end gap-x-(--chart-middle) leading-4"
          >
            {names}
          </div>
          {other}
        </div>
      ) : (
        <div
          data-slot={`${slot}-sides-row`}
          className="flex flex-wrap items-center gap-x-4 gap-y-1"
        >
          {names}
          {other}
        </div>
      )}
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function MirrorBarChart(
  {
    data: given,
    index,
    sides,
    orientation = "horizontal",
    names = "middle",
    measure = "value",
    compare,
    labels = "none",
    joined = false,
    order = "given",
    size = "md",
    format,
    axisFormat,
    locale,
    indexAxis,
    valueAxis,
    grid = {},
    annotations,
    children,
    className,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const resolved = useFormatLocale(locale);
  const upright = orientation === "vertical";
  const middle = !upright && names === "middle";
  const data = order === "reversed" ? [...given].reverse() : given;

  // Both sides are amounts, and a minus sign would only say which way a bar goes.
  const read = (key: string) =>
    data.map((row) => {
      const value = readValue(row, key);
      return value === null || value < 0 ? null : value;
    });
  const raw = [...sides.map(({ key }) => key), ...(compare?.sides ?? [])].map(read);
  const inParts = measure === "percent";
  // What is compared is a whole of its own.
  const sums = [0, 0, 2, 2].map((first) =>
    raw
      .slice(first, first + 2)
      .reduce((all, line) => line.reduce<number>((s, v) => s + (v ?? 0), all), 0),
  );
  const values = raw.map((line, s) =>
    inParts ? line.map((v) => (v === null ? null : v / (sums[s] || 1))) : line,
  );
  const series = [
    ...sides,
    ...(compare?.sides ?? []).map((_, s) => ({
      key: `compare ${s}`,
      label: `${sides[s as 0 | 1].label}, ${compare?.label}`,
      color: sides[s as 0 | 1].color ?? `var(--chart-${s + 1})`,
    })),
  ];
  // An average of one side would stand on the other, and between the halves a value has no one place.
  const kept = annotations?.filter(
    (item) =>
      !["average", "median", "trend"].includes(item.type) &&
      !(middle && (item.type === "note" || ("axis" in item && item.axis === "value"))),
  );
  // One scale and one end for both, or the comparison is false: also with a target far out on one side.
  const furthest = [...values, annotationReach(kept ?? [])].reduce(
    (most, line) => line.reduce<number>((m, v) => Math.max(m, Math.abs(v ?? 0)), most),
    0,
  );

  // A pyramid of every year of age is as high as one of five-year groups, with fewer names.
  const many = joined && data.length > MANY;
  const height = many
    ? Math.max(0.2, mostHeight[size] / data.length)
    : joined
      ? joinedHeights[size]
      : (middle ? rowHeights : startHeights)[size];
  // The names of the sides stand in the room of the rows.
  const head = compare ? 2.25 : 1;
  const last = data.length - 1;
  const named = data.flatMap((_, row) =>
    !many || row === last || (row % 5 === 0 && (last - row) * height >= 1.1) ? [row] : [],
  );
  const texts = named.map((row) => labelOf(data[row] as object, index));
  const showsNames = indexAxis?.labels !== "none";
  const room: Room = {
    className: !(middle && showsNames)
      ? "[--chart-middle:0px] [--chart-seam:1]"
      : joined
        ? "[--chart-middle:var(--chart-names)] [--chart-seam:0]"
        : "[--chart-middle:0px] [--chart-seam:1] @sm:[--chart-middle:var(--chart-names)] @sm:[--chart-seam:0]",
    style: { "--chart-names": `min(${longestText(texts)}ch + 1rem, 8rem, 30cqi)` } as CSSProperties,
  };
  const unsigned = { signDisplay: "never" } as const;
  const count = exactFormat(raw.flat(), resolved, { ...format, ...unsigned });
  const written = inParts ? exactFormat(values.flat(), resolved, percentFormat) : count;
  const noteAt = (s: number, row: number) => {
    const own = raw[s]?.[row] ?? null;
    return inParts && own !== null ? count.format(own) : undefined;
  };
  const hasLabels = labels === "values" && !many;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      data={data}
      index={index as never}
      series={series as never}
      values={values}
      spans={(shown) =>
        shown.map((s) =>
          (values[s] ?? []).map((value) =>
            // Nothing is drawn for a zero: an outline would leave a stroke, and for a number see UprightBars.
            value === null || (value === 0 && (s > 1 || (upright && s === 0)))
              ? null
              : { from: 0, to: s % 2 === (upright ? 1 : 0) ? -value : value },
          ),
        )
      }
      reach={[-furthest, furthest]}
      noteAt={noteAt}
      // The outlines have no sample among those of the tooltip.
      details={
        compare &&
        ((row, shown) =>
          shown.map((s) => {
            const value = values[s]?.[row] ?? null;
            return {
              key: `${s}`,
              label: series[s]?.label ?? "",
              value,
              text: value === null ? (props.noValueLabel ?? "No data") : written.format(value),
              note: noteAt(s, row),
              series: s < 2 ? s : undefined,
            };
          }))
      }
      mode="band"
      orientation={orientation}
      swatch="bar"
      size={size}
      locale={locale}
      format={{ ...(inParts ? percentFormat : format), ...unsigned }}
      axisFormat={
        axisFormat
          ? { ...axisFormat, ...unsigned }
          : inParts
            ? { ...percentFormat, ...unsigned }
            : undefined
      }
      legend={false}
      guide="index"
      rowHeight={upright ? undefined : height + head / Math.max(1, data.length)}
      indexAxis={middle ? { ...indexAxis, labels: "none" } : indexAxis}
      indexTicks={many && !upright ? texts : undefined}
      // For two sides twice the stretches, or one long bar would leave half of the plot empty.
      valueAxis={{ ticks: { sm: 4, md: 6, lg: 8 }[size], ...valueAxis }}
      grid={grid}
      annotations={kept}
      className={cn(
        // Bars that touch are one shape, and round ends would tear it.
        joined && "**:data-[slot=mirror-bar-chart-bar]:rounded-none!",
        // The axis of the two sides stands there.
        !upright && "**:data-[slot=mirror-bar-chart-value-labels]:invisible",
        className,
      )}
    >
      <SideNames sides={sides} compare={compare?.label} room={upright ? undefined : room} />
      {middle ? (
        <MiddlePlot
          grid={grid}
          hiddenAxis={valueAxis?.hidden === true}
          named={new Set(showsNames ? named : [])}
          joined={joined}
          labels={hasLabels}
          room={room}
        />
      ) : (
        <>
          <ChartPlot>
            {upright ? (
              <UprightBars joined={joined} labels={hasLabels} />
            ) : (
              <HalfBars joined={joined} labels={hasLabels} />
            )}
          </ChartPlot>
          {upright || valueAxis?.hidden ? null : <SidesAxis room={room} />}
        </>
      )}
      {children}
    </ChartFrame>
  );
});

/** The bars of a side in the half of their own, so that a zero has its number there, too. */
function HalfBars({ joined, labels }: { joined: boolean; labels: boolean }) {
  const frame = useChartFrame("MirrorBarChart");
  return (
    <Halves frame={frame}>
      {(side) => <Bars keys={shownOf(frame, side)} joined={joined} labels={labels} />}
    </Halves>
  );
}

/** The bars of both sides. ChartBars writes a zero below the line, where it would be one of the lower side. */
function UprightBars({ joined, labels }: { joined: boolean; labels: boolean }) {
  const { series, visible, values, x, y, band, formatValue } = useChartFrame("MirrorBarChart");
  const zero = y(0);
  return (
    <>
      <Bars keys={series.filter(({ hidden }) => !hidden)} joined={joined} labels={labels} />
      {labels && !series[0]?.hidden
        ? visible.map((row) =>
            values[0]?.[row] === 0 ? (
              <ChartBarLabel
                key={row}
                at={`${round(x(row))}%`}
                from={zero}
                // Which side of the line the end is on says where the number goes.
                to={zero - 1e-6}
                text={formatValue(0, 0)}
                room={`${round(band)}cqi`}
              />
            ) : null,
          )
        : null}
    </>
  );
}

/** Two sides that grow out from a shared middle, in one scale: age groups, or money in and out. */
export const MirrorBarChart = Chart as unknown as <T extends object>(
  props: MirrorBarChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
