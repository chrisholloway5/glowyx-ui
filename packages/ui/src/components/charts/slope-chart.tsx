"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type ChartFrameMark,
  type ChartFrameView,
  useChartActive,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { linesOf, placesOf } from "../../lib/bump-chart-ranks.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { seriesStyle, toneStyle } from "../../lib/chart-marks.js";
import { watchSizes } from "../../lib/chart-sizes.js";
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
import {
  keptLabels,
  nearestSlope,
  type SlopeLine,
  slopeMiddle,
  slopePaths,
  spreadKept,
} from "../../lib/slope-chart-lines.js";
import { type ChartBaseProps, ChartFrame, type ChartFrameText, ChartPlot } from "./chart-frame.js";

// Physical sides: ml-(--glowyx-slope-chart-start) mr-(--glowyx-slope-chart-end) left-full right-full pl-2.5 pr-2.5 -mr-1.5 pr-1.5 text-left text-right left-0.5 right-0.5 pl-2. A plot runs from left to right on every page, the first column on the left.

/** One upright axis: the number field it reads, and its name. */
export interface SlopeChartColumn<K extends string = string> {
  key: K;
  label: string;
}

/** The words the chart writes itself, for another language. Places in braces are filled in. */
export interface SlopeChartText extends ChartFrameText {
  /** Names the change in the tooltip and the table. Default "Change". */
  moved: string;
  /** What a line did. Default "up {change}", "down {change}" and "no change". */
  up: string;
  down: string;
  same: string;
  /** How far, where the values are percentages. Default "{change} points". */
  points: string;
  /** The summary. Default "{count} lines from {first} to {last}: {up} up, {down} down, {same} unchanged." */
  way: string;
  /** Default "The largest change is {name}, {change}." */
  most: string;
}

const english = {
  choose: "Point at a line to select it",
  selected: "selected",
  moved: "Change",
  up: "up {change}",
  down: "down {change}",
  same: "no change",
  points: "{change} points",
  way: "{count} lines from {first} to {last}: {up} up, {down} down, {same} unchanged.",
  most: "The largest change is {name}, {change}.",
} satisfies Partial<SlopeChartText>;

export interface SlopeChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    | "legend"
    | "legendPlacement"
    | "hiddenSeries"
    | "defaultHiddenSeries"
    | "onHiddenSeriesChange"
    | "range"
    | "defaultRange"
    | "onRangeChange"
    | "indexAxis"
    | "valueAxis"
    | "axisFormat"
    | "grid"
    | "guide"
    | "group"
    | "rowWidth"
    | "timeZone"
    | "text"
  > {
  /** One row for each line. */
  data: readonly T[];
  /** The field that names the lines. */
  index: LabelKey<T>;
  /** The upright axes from left to right, two to five: a number field each. */
  columns: readonly SlopeChartColumn<NumericKey<T>>[];
  /** The name of a line, or of several, that keep their colour while the others are grey. With `idKey` its id. */
  highlight?: string | readonly string[] | undefined;
  /** What the colours say: which way a line went, which one it is, or nothing. Default "direction". */
  colorBy?: "direction" | "row" | "none" | undefined;
  /** Which way is the good one: waiting times should go down. It swaps the two colours. Default "up". */
  goodWhen?: "up" | "down" | undefined;
  /**
   * What stands beside the outer axes: names and values at both, the names only at the last one, or only values. A chart
   * under 28rem has the names at the last one only. Default "both".
   */
  labels?: "both" | "end" | "values" | undefined;
  /**
   * Places in a ranking instead of values: 1 for the highest value, or for the lowest with `goodWhen="down"`. Default
   * false.
   */
  rank?: boolean | undefined;
  /** A "log" scale shows equal ratios as equal slopes. It has no place for zero and below. Default "linear". */
  valueScale?: "linear" | "log" | undefined;
  /** Whether the height fits the values, or begins at zero. Default "data". */
  baseline?: "data" | "zero" | undefined;
  /** The picked line, by its name or by `idKey`. With it or `onValueChange` lines can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
  text?: Partial<SlopeChartText> | undefined;
}

export type SlopeChartProps<T extends object = object> = SlopeChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<SlopeChartOwnProps<object>, "index" | "columns" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    columns: readonly SlopeChartColumn[];
    idKey?: string | undefined;
  };

const slot = "slope-chart";
const grey = "color-mix(in oklab, var(--foreground, currentColor) 22%, var(--card, Canvas))";
/** The height of the plot in pixels before it is measured, and of a label in one line. */
const nominal = { sm: 124, md: 220, lg: 348 } as const;
const LINE = 16;
/** A label that had to move further than this gets a hairline to its dot. */
const MOVED = 4;

/** What the chart knows of one line. */
interface Slope {
  id: string;
  name: string;
  color: string;
  /** The value or the place on each axis as written, null for none. */
  texts: readonly (string | null)[];
  /** The last column with a value, -1 for none. */
  last: number;
  /** How far it went, with more on top. Null with fewer than two values. */
  change: number | null;
  /** Whether it is in front of the others: highlighted, or picked. */
  front: boolean;
  /** Whether it is grey, behind those in front. */
  sunk: boolean;
}

/** The places of all lines on the screen. */
const placesIn = ({ values, y }: ChartFrameView): SlopeLine[] =>
  values.map((line) => line.map((value) => (value === null ? null : y(value))));

const stroke = "fill-none [vector-effect:non-scaling-stroke]";
const dot =
  "absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) [print-color-adjust:exact]";

/** One line: a path, a dashed one over an axis without a value, and its dots. */
function drawn(
  { id, color, front, sunk }: Slope,
  line: SlopeLine,
  xs: readonly number[],
  active = false,
): { paths: ReactNode; dots: ReactNode } {
  const { solid, dashed } = slopePaths(xs, line);
  const path = (d: string, dash?: string) =>
    d ? (
      <path
        key={`${id} ${dash}`}
        data-slot={`${slot}-line`}
        data-series={id}
        data-gap={dash ? "" : undefined}
        d={d}
        strokeWidth={active || front ? 3 : 2}
        strokeDasharray={dash}
        className={cn(
          stroke,
          "stroke-(--chart-color)",
          sunk && !active ? "forced-colors:stroke-[GrayText]" : "forced-colors:stroke-[CanvasText]",
        )}
        style={colorOf(color)}
      />
    ) : null;
  return {
    paths: [path(solid), path(dashed, "4 4")],
    dots: line.map((y, i) =>
      y === null ? null : (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a dot is its column
          key={`${id} ${i}`}
          data-slot={`${slot}-dot`}
          data-series={id}
          className={cn(
            dot,
            active || front ? "size-2" : "size-1.5",
            sunk && !active ? "forced-colors:bg-[GrayText]" : "forced-colors:bg-[CanvasText]",
          )}
          style={{ ...colorOf(color), left: `${round(xs[i] as number)}%`, top: `${round(y)}%` }}
        />
      ),
    ),
  };
}

const Canvas = ({ children }: { children: ReactNode }) => (
  <svg
    aria-hidden="true"
    data-slot={`${slot}-canvas`}
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    className="absolute inset-0 size-full overflow-visible"
  >
    {children}
  </svg>
);

/** The upright axes and all lines, the grey ones behind the others. */
function Lines({
  slopes,
  screenRef,
}: {
  slopes: readonly Slope[];
  /** Where the pointer finds the places of the lines. */
  screenRef: { current: readonly SlopeLine[] };
}) {
  const frame = useChartFrame("SlopeChart");
  useEffect(() => {
    screenRef.current = placesIn(frame);
  });
  const { visible, x, ids, animate, plotRef } = frame;
  const { values, reveal } = useChartMotion(placesIn(frame), {
    ref: plotRef,
    series: slopes.map(({ id }) => id),
    keys: ids,
    animate,
  });
  const xs = visible.map(x);
  const layers = slopes
    .map((slope, s) => ({ slope, line: values[s] ?? [] }))
    .sort((a, b) => Number(b.slope.sunk) - Number(a.slope.sunk))
    .map(({ slope, line }) => drawn(slope, line, xs));
  return (
    <>
      {xs.map((at) => (
        <span
          key={at}
          data-slot={`${slot}-axis`}
          aria-hidden="true"
          className="absolute -inset-y-1 w-px -translate-x-1/2 bg-border [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
          style={{ left: `${round(at)}%` }}
        />
      ))}
      <StandBack>
        <div
          data-slot={`${slot}-lines`}
          className="absolute inset-0"
          style={
            reveal < 1
              ? { clipPath: `inset(-1rem ${round((1 - reveal) * 100)}% -1rem -1rem)` }
              : undefined
          }
        >
          <Canvas>{layers.map(({ paths }) => paths)}</Canvas>
          {layers.map(({ dots }) => dots)}
        </div>
      </StandBack>
      <ActiveLine slopes={slopes} xs={xs} />
    </>
  );
}

/** Lets all lines fade while the reader is on one, without drawing them again. */
function StandBack({ children }: { children: ReactNode }) {
  const { mark } = useChartActive("SlopeChart");
  return (
    <div
      data-slot={`${slot}-back`}
      aria-hidden="true"
      className={cn(
        "absolute inset-0 transition-opacity duration-150 motion-reduce:transition-none",
        mark && "opacity-30 print:opacity-100",
      )}
    >
      {children}
    </div>
  );
}

function ActiveLine({ slopes, xs }: { slopes: readonly Slope[]; xs: readonly number[] }) {
  const frame = useChartFrame("SlopeChart");
  const { mark } = useChartActive("SlopeChart");
  const slope = slopes[mark?.series ?? -1];
  const line = placesIn(frame)[mark?.series ?? -1];
  if (!slope || !line) return null;
  const { paths, dots } = drawn(slope, line, xs, true);
  return (
    <div
      data-slot={`${slot}-active`}
      aria-hidden="true"
      className="absolute inset-0 print:hidden"
      style={
        {
          ...colorOf(slope.color),
          filter:
            "drop-shadow(0 0 5px color-mix(in oklab, var(--chart-color) calc(70% * var(--glow-dark, 0)), transparent))",
        } as CSSProperties
      }
    >
      <Canvas>{paths}</Canvas>
      {dots}
    </div>
  );
}

/**
 * The names of the columns, each over its axis. The outer ones may reach into the room beside the plot, and none goes
 * more than half the way to the next axis.
 */
function Heads() {
  const { visible, x, rows } = useChartFrame("SlopeChart");
  const step = 100 / Math.max(1, visible.length - 1);
  const last = visible.length - 1;
  return (
    <div
      data-slot={`${slot}-heads`}
      aria-hidden="true"
      className="relative h-4 font-medium text-foreground [grid-area:above]"
    >
      {visible.map((column, i) => {
        const room = `var(--glowyx-slope-chart-${i === 0 ? "start" : "end"})`;
        const outer = i === 0 || i === last;
        // Half the way to the next axis, as the stage measures it: the plot is what the rooms leave of that.
        const inner = `(${round(step / 200)} * (100cqi - var(--glowyx-slope-chart-start) - var(--glowyx-slope-chart-end)) - 2px)`;
        return (
          <span
            key={column}
            data-slot={`${slot}-head`}
            dir="auto"
            className={cn(
              "absolute top-0 h-4 leading-4",
              // One between two others is there as a whole, or gone.
              outer
                ? "truncate"
                : "flex flex-wrap justify-center overflow-hidden before:h-4 before:w-px before:content-['']",
            )}
            style={{
              left: `${round(x(column))}%`,
              translate:
                last === 0 || !outer
                  ? "-50%"
                  : i === 0
                    ? `min(${inner} - 100%, max(-50%, -1 * ${room}))`
                    : `max(-1 * ${inner}, min(-50%, ${room} - 100%))`,
              ...(outer
                ? {
                    maxWidth: last === 0 ? "100%" : `calc(${inner} + ${room})`,
                  }
                : { width: `calc(${round(step)}% - 4px)` }),
            }}
          >
            {rows[column]}
          </span>
        );
      })}
    </div>
  );
}

/** The heights of a box and of the labels in it, once there is a page. `key` says which labels they are. */
function useHeights(ref: { readonly current: HTMLElement | null }, key: string) {
  const [measured, setMeasured] = useState<{ height: number; heights: readonly number[] }>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: other labels are other heights
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const labels = Array.from(box.children) as HTMLElement[];
    return watchSizes([box, ...labels], () => {
      const next = {
        height: box.clientHeight,
        heights: labels.map((label) => label.offsetHeight),
      };
      setMeasured((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
    });
  }, [ref, key]);
  return measured;
}

/** How much a label counts where not all have room. */
const weightOf = ({ front, change }: Slope, active: boolean) =>
  front || active ? Number.POSITIVE_INFINITY : Math.abs(change ?? -1e-9);

/** The labels of the lines beside one outer axis: they keep the order of their dots, and none covers the next. */
function Labels({
  side,
  slopes,
  named,
}: {
  side: "start" | "end";
  slopes: readonly Slope[];
  named: boolean;
}) {
  const frame = useChartFrame("SlopeChart");
  const { size, pick, visible } = frame;
  const { mark, cursor } = useChartActive("SlopeChart");
  const ref = useRef<HTMLDivElement>(null);
  const end = side === "end";
  const column = end ? visible.length - 1 : 0;

  const places = placesIn(frame);
  const own = slopes.flatMap((slope, s) => {
    const place = places[s]?.[column] ?? null;
    return place === null ? [] : [{ slope, s, place }];
  });
  const measured = useHeights(
    ref,
    own.map(({ slope }) => `${slope.name} ${slope.texts[column]}`).join("\n"),
  );
  const height = measured?.height || nominal[size];
  const heights = own.map((_, i) => measured?.heights[i] || LINE);
  const kept = keptLabels(
    heights,
    own.map(({ slope, s }) => weightOf(slope, mark?.series === s)),
    // Half a line may stand out at either end of the plot.
    height + LINE,
  );
  const wishes = own.map(({ place }) => (place / 100) * height);
  const tops = spreadKept(wishes, heights, kept, height);

  /** The place of a line among those the slider walks. */
  const walked = (s: number) => frame.marks?.findIndex(({ series }) => series === s) ?? -1;
  return (
    // The slider and the table say all of it, and the slider picks. For a mouse a name is the larger target.
    <div
      ref={ref}
      data-slot={`${slot}-labels`}
      data-side={side}
      aria-hidden="true"
      className="pointer-events-none relative mt-2 min-h-0 [grid-area:plot]"
      onPointerLeave={cursor.hide}
      onPointerOver={({ target, pointerType }) => {
        const label = (target as Element).closest<HTMLElement>("[data-line]");
        if (label && pointerType !== "touch") cursor.show(walked(Number(label.dataset.line)));
      }}
      onClick={({ target }) => {
        const label = (target as Element).closest<HTMLElement>("[data-line]");
        const slope = slopes[Number(label?.dataset.line ?? -1)];
        if (slope) pick?.(slope.id);
      }}
    >
      {own.map(({ slope, s }, i) => {
        const [wish, top] = [wishes[i] as number, tops[i] as number];
        const active = mark?.series === s;
        const strong = active || slope.front;
        const value = (
          <bdi
            data-slot={`${slot}-value`}
            className="shrink-0 text-muted-foreground tabular-nums"
            suppressHydrationWarning
          >
            {slope.texts[column]}
          </bdi>
        );
        // Chromium hangs the dots of a cut name out at the right, where the padding keeps them in sight.
        const name = named ? (
          <span
            data-slot={`${slot}-name`}
            dir="auto"
            className={cn(
              "line-clamp-2 min-w-0 wrap-break-word",
              end ? "text-left" : "-mr-1.5 pr-1.5 text-right @max-md:hidden",
              slope.sunk && !active && "text-muted-foreground",
              strong && "font-medium",
            )}
          >
            {slope.name}
          </span>
        ) : null;
        return (
          <span
            key={slope.id}
            data-slot={`${slot}-label`}
            data-series={slope.id}
            data-line={s}
            // Its side goes by the plot, which isn't mirrored, and only the words in it by the page.
            dir="ltr"
            className={cn(
              "absolute flex w-max -translate-y-1/2 items-center gap-1.5 text-foreground leading-4",
              pick && "cursor-(--glowyx-cursor-action,pointer)",
              kept.has(i) ? "pointer-events-auto" : "invisible",
              end
                ? "left-full max-w-(--glowyx-slope-chart-end) pl-2.5"
                : "right-full max-w-(--glowyx-slope-chart-start) pr-2.5",
            )}
            style={{ top: `${round((top / height) * 100)}%` }}
          >
            {Math.abs(top - wish) > MOVED ? (
              <svg
                aria-hidden="true"
                data-slot={`${slot}-lead`}
                viewBox="0 0 10 100"
                preserveAspectRatio="none"
                className={cn("absolute w-2 overflow-visible", end ? "left-0.5" : "right-0.5")}
                // From the dot to the middle of the label.
                style={{ height: Math.abs(top - wish), [top > wish ? "bottom" : "top"]: "50%" }}
              >
                <path
                  data-slot={`${slot}-lead-line`}
                  d={top > wish === end ? "M0 0L10 100" : "M0 100L10 0"}
                  className={cn(
                    stroke,
                    "stroke-muted-foreground/60 forced-colors:stroke-[CanvasText]",
                  )}
                />
              </svg>
            ) : null}
            {end ? value : name}
            {end ? name : value}
          </span>
        );
      })}
    </div>
  );
}

/** How far a name stands above or below its dot where it has no room beside it. */
const ASIDE = 12;

/**
 * The names of the lines that stop at one axis before the last, each beside its last dot. A narrow plot has no room
 * there: they stand over or under it, on the side that the line doesn't come from. Either way none covers the next.
 */
function Stopped({
  column,
  slopes,
  both,
}: {
  column: number;
  slopes: readonly Slope[];
  both: boolean;
}) {
  const frame = useChartFrame("SlopeChart");
  const { mark } = useChartActive("SlopeChart");
  const ref = useRef<HTMLDivElement>(null);
  const places = placesIn(frame);
  const own = slopes.flatMap((slope, s) => {
    const line = places[s] ?? [];
    const y = line[column] ?? null;
    if (slope.last !== column || y === null) return [];
    const before = line.filter((at) => at !== null).at(-2) ?? y;
    return [{ slope, s, y, aside: before > y ? -ASIDE : ASIDE }];
  });
  const measured = useHeights(ref, own.map(({ slope }) => slope.name).join("\n"));
  const height = measured?.height || nominal[frame.size];
  const heights = own.map((_, i) => measured?.heights[i] || LINE);
  const kept = keptLabels(
    heights,
    own.map(({ slope, s }) => weightOf(slope, mark?.series === s)),
    height,
  );
  const beside = own.map(({ y }) => (y / 100) * height);
  const wide = spreadKept(beside, heights, kept, height);
  const narrow = spreadKept(
    beside.map((wish, i) => wish + (own[i]?.aside ?? 0)),
    heights,
    kept,
    height,
  );
  const x = frame.x(column);
  return (
    <div
      ref={ref}
      data-slot={`${slot}-stopped-names`}
      aria-hidden="true"
      className="absolute inset-0"
    >
      {own.map(({ slope }, i) => (
        <span
          key={slope.id}
          data-slot={`${slot}-stopped`}
          data-series={slope.id}
          dir="auto"
          className={cn(
            "absolute top-(--glowyx-slope-chart-under) max-w-full -translate-y-1/2 truncate text-foreground leading-4 @3xs:top-(--glowyx-slope-chart-beside) @3xs:max-w-(--glowyx-slope-chart-room) @3xs:translate-x-0 @3xs:pl-2",
            "translate-x-[min(0px,var(--glowyx-slope-chart-room)-100%)]",
            "[text-shadow:0_0_2px_var(--card),0_0_2px_var(--card)]",
            !kept.has(i) && "invisible",
            // A wide chart has the name at the other side of the dot already.
            column === 0 && both && "opacity-[calc(1-var(--chart-both))]",
          )}
          style={
            {
              left: `${round(x)}%`,
              "--glowyx-slope-chart-under": `${round(((narrow[i] as number) / height) * 100)}%`,
              "--glowyx-slope-chart-beside": `${round(((wide[i] as number) / height) * 100)}%`,
              "--glowyx-slope-chart-room": `${round(100 - x)}cqi`,
            } as CSSProperties
          }
        >
          {slope.name}
        </span>
      ))}
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function SlopeChart(
  {
    data,
    index,
    columns,
    idKey,
    highlight = [],
    colorBy = "direction",
    goodWhen = "up",
    labels = "both",
    rank = false,
    valueScale = "linear",
    baseline = "data",
    value,
    defaultValue,
    onValueChange,
    tooltip = true,
    text: ownText,
    format,
    locale: given,
    indexLabel,
    noValueLabel = "No data",
    className,
    style,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  const screenRef = useRef<readonly SlopeLine[]>([]);
  const text = { ...english, ...ownText };
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;

  const names = data.map((row) => labelOf(row, index));
  const fields = idKey ? data.map((row) => labelOf(row, idKey)) : names;
  // Two lines of one name are still two.
  const ids = fields.map((id, s) => (fields.indexOf(id) === s ? id : `${id} ${s + 1}`));

  const amounts = data.map((row) =>
    columns.map(({ key }) => {
      const amount = readValue(row, key);
      return valueScale === "log" && !rank && amount !== null && amount <= 0 ? null : amount;
    }),
  );
  const places = rank ? placesOf(amounts, goodWhen === "up" ? "highest" : "lowest") : amounts;
  // Those that share a place stand on two lines, or one would hide the other.
  const { lines, count } = rank
    ? linesOf(places, [...columns.keys()], Number.POSITIVE_INFINITY)
    : { lines: amounts, count: 0 };

  const all = amounts.flat();
  const plain = valueFormat(locale);
  const amountFormat = exactFormat(all, locale, format);
  const inPercent = !rank && format?.style === "percent";
  const write = (at: number) => (rank ? plain : amountFormat).format(at);
  // From 34% to 51% is up 17 points, and by half.
  const changes = places.map((line) => {
    const known = line.filter((at) => at !== null);
    const [from, to] = [known[0], known[known.length - 1]];
    if (known.length < 2 || from === undefined || to === undefined) return null;
    const change = Number((to - from).toPrecision(12));
    return rank ? -change : change;
  });
  const far = inPercent
    ? exactFormat(
        changes.map((change) => change && change * 100),
        locale,
      )
    : rank
      ? plain
      : exactFormat(changes, locale, format);
  const changeText = (change: number | null) => {
    if (change === null) return noValueLabel;
    if (change === 0) return text.same;
    const own = far.format(Math.abs(change) * (inPercent ? 100 : 1));
    return fillTemplate(change > 0 ? text.up : text.down, {
      change: inPercent ? fillTemplate(text.points, { change: own }) : own,
    });
  };

  // A name that isn't there, or no longer, must not leave all lines grey.
  const chosen = picked !== null && ids.includes(picked) ? picked : highlight;
  const front = (typeof chosen === "string" ? [chosen] : chosen).filter((id) => ids.includes(id));
  const good = rank || goodWhen === "up";
  const tones = { up: good ? "up" : "down", down: good ? "down" : "up" } as const;
  const colorAt = (s: number) => {
    if (colorBy !== "direction") return seriesStyle(colorBy === "row" ? s : 0).color;
    const change = changes[s] ?? 0;
    return change === 0
      ? "var(--muted-foreground, currentColor)"
      : toneStyle(tones[change > 0 ? "up" : "down"]).color;
  };
  const slopes = ids.map((id, s): Slope => {
    const own = lines[s] ?? [];
    const sunk = front.length > 0 && !front.includes(id);
    return {
      id,
      name: names[s] ?? "",
      color: sunk ? grey : colorAt(s),
      texts: (places[s] ?? []).map((at) => (at === null ? null : write(at))),
      last: own.reduce<number>((last, at, i) => (at === null ? last : i), -1),
      change: changes[s] ?? null,
      front: front.includes(id),
      sunk,
    };
  });
  /** Those that the slider walks, in the order of the data. */
  const walk = slopes.flatMap(({ last }, s) => (last < 0 ? [] : [s]));

  /** In a ranking the place, and the value it comes from. */
  const noteAt = (s: number, column: number) => {
    const amount = amounts[s]?.[column] ?? null;
    return rank && amount !== null ? amountFormat.format(amount) : undefined;
  };
  const cellAt = (s: number, column: number) => {
    const own = slopes[s]?.texts[column];
    const note = noteAt(s, column);
    return `${own ?? noValueLabel}${note ? ` (${note})` : ""}`;
  };
  const marksOf = ({ visible, x, y }: ChartFrameView) => {
    const xs = visible.map(x);
    return walk.flatMap((s): ChartFrameMark[] => {
      const middle = slopeMiddle(
        xs,
        (lines[s] ?? []).map((at) => (at === null ? null : y(at))),
      );
      const { id, name, last, change } = slopes[s] as Slope;
      if (!middle) return [];
      return [
        {
          id,
          row: last,
          series: s,
          ...middle,
          title: name,
          details: [
            ...columns.map(({ key, label }, column) => ({
              key,
              label,
              value: amounts[s]?.[column] ?? null,
              text: slopes[s]?.texts[column] ?? noValueLabel,
              note: noteAt(s, column),
            })),
            ...(change === null
              ? []
              : [
                  {
                    key: "change of the line",
                    label: text.moved,
                    value: change,
                    text: changeText(change),
                  },
                ]),
          ],
        },
      ];
    });
  };

  // Up and down go by where the lines end, from the highest on the screen to the lowest.
  const levelOf = (s: number) => {
    const level = lines[s]?.[slopes[s]?.last ?? -1] ?? 0;
    return rank ? level : -level;
  };
  const down = walk.map((_, i) => i);
  down.sort((a, b) => levelOf(walk[a] as number) - levelOf(walk[b] as number) || a - b);
  const xsOf = columns.map((_, i) => (columns.length > 1 ? (i / (columns.length - 1)) * 100 : 50));

  const moves = walk.flatMap((s) => {
    const change = changes[s] ?? null;
    return change === null ? [] : [{ s, change }];
  });
  const most = moves.reduce<(typeof moves)[number] | undefined>(
    (best, move) => (Math.abs(move.change) > Math.abs(best?.change ?? 0) ? move : best),
    undefined,
  );
  const summary = [
    fillTemplate(text.way, {
      count: plain.format(walk.length),
      first: columns[0]?.label ?? "",
      last: columns[columns.length - 1]?.label ?? "",
      up: plain.format(moves.filter(({ change }) => change > 0).length),
      down: plain.format(moves.filter(({ change }) => change < 0).length),
      same: plain.format(moves.filter(({ change }) => change === 0).length),
    }),
    most && fillTemplate(text.most, { name: names[most.s] ?? "", change: changeText(most.change) }),
  ];

  // Without numbers beside it the axis needs no round ends, and the lines get all of the height.
  const known = all.filter((at) => at !== null);
  const [low, high] = [Math.min(...known), Math.max(...known)];
  const fits = baseline === "data" && low < high && !props.annotations?.length;
  const ends = rank ? [0.5, Math.max(1, count) + 0.5] : fits ? [low, high] : [];

  const named = longestText(slopes.filter(({ last }) => last >= 0).map(({ name }) => name));
  /** The room beside an axis: the longest value, and with names the longest of them. */
  const roomOf = (column: number) =>
    `calc(${longestText(slopes.map(({ texts }) => texts[column] ?? ""))}ch + 1rem)`;
  // More than the gap: a short name of wide letters is wider than so many digits.
  const nameRoom = `calc(${named}ch + 1rem)`;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      // The frame's rows are the columns, and its series the lines.
      data={columns as readonly SlopeChartColumn[]}
      index="label"
      idKey="key"
      series={slopes.map(({ id, name, color }) => ({ key: id as never, label: name, color }))}
      values={lines}
      valueScale={rank ? "linear" : valueScale}
      baseline={baseline}
      min={ends[0]}
      max={ends[1]}
      valueAxis={{ hidden: true, reverse: rank }}
      indexAxis={{ labels: "none" }}
      grid={{ lines: "none" }}
      legend={false}
      group={false}
      activeDots={false}
      marks={marksOf}
      value={picks ? picked : undefined}
      onValueChange={picks ? setPicked : undefined}
      tooltip={tooltip && { placement: "mark", ...(tooltip === true ? {} : tooltip) }}
      cursor={{
        start: Math.max(
          0,
          walk.findIndex((s) => ids[s] === picked),
        ),
        locate: (pointer) =>
          nearestSlope(
            pointer,
            xsOf,
            walk.map((s) => screenRef.current[s] ?? []),
          ),
        step: (from, key) => {
          if (key === "ArrowRight") return Math.min(walk.length - 1, from + 1);
          if (key === "ArrowLeft") return Math.max(0, from - 1);
          const by = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
          return by === 0 ? null : (down[down.indexOf(from) + by] ?? from);
        },
        textAt: (i) => {
          const s = walk[i] ?? 0;
          const parts = columns.map(({ label }, column) => `${label} ${cellAt(s, column)}`);
          const change = changes[s] ?? null;
          if (change !== null) parts.push(changeText(change));
          if (picked !== null && ids[s] === picked) parts.push(text.selected);
          return `${names[s]}: ${parts.join(", ")}`;
        },
      }}
      summaryText={summary.filter(Boolean).join(" ")}
      table={{
        head: [indexLabel ?? index, ...columns.map(({ label }) => label), text.moved],
        rows: names.map((header, s) => ({
          header,
          cells: [...columns.map((_, column) => cellAt(s, column)), changeText(changes[s] ?? null)],
        })),
      }}
      format={format}
      locale={given}
      noValueLabel={noValueLabel}
      text={{ choose: text.choose, ...ownText }}
      className={cn(
        "[&_[data-slot=slope-chart-stage-grid]]:[--glowyx-slope-chart-start:min(var(--glowyx-slope-chart-values-start)+var(--chart-both)*var(--glowyx-slope-chart-names-start),33cqi)]",
        // Under 28rem the names stand on this side alone, and get some of the other side's room.
        "[&_[data-slot=slope-chart-stage-grid]]:[--glowyx-slope-chart-end:min(var(--glowyx-slope-chart-values-end)+var(--glowyx-slope-chart-names-end),(50-17*var(--chart-both))*1cqi)]",
        // A plot between two columns of names is narrow, and the card may lie over those beside it.
        "[&_[data-slot=chart-tooltip]]:max-w-[min(18rem,max(100%,11.5rem))]",
        "[&_[data-slot=slope-chart-stage-grid]]:mr-(--glowyx-slope-chart-end) [&_[data-slot=slope-chart-stage-grid]]:ml-(--glowyx-slope-chart-start)",
        className,
      )}
      style={
        {
          "--glowyx-slope-chart-values-start": roomOf(0),
          "--glowyx-slope-chart-values-end": roomOf(columns.length - 1),
          "--glowyx-slope-chart-names-start": labels === "both" ? nameRoom : "0px",
          "--glowyx-slope-chart-names-end": labels === "values" ? "0px" : nameRoom,
          ...style,
        } as CSSProperties
      }
      suppressHydrationWarning
    >
      <ChartPlot>
        <Lines slopes={slopes} screenRef={screenRef} />
        {labels === "values"
          ? null
          : columns
              .slice(0, -1)
              .map(({ key }, column) => (
                <Stopped key={key} column={column} slopes={slopes} both={labels === "both"} />
              ))}
      </ChartPlot>
      <Heads />
      {columns.length > 1 ? (
        <Labels side="start" slopes={slopes} named={labels === "both"} />
      ) : null}
      <Labels side="end" slopes={slopes} named={labels !== "values"} />
      {children}
    </ChartFrame>
  );
});

/** Before and after for many things at once, with one straight line each. */
export const SlopeChart = Chart as unknown as <T extends object>(
  props: SlopeChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
