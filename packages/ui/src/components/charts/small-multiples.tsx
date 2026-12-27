"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  ChartContext,
  type ChartFrameView,
  type ChartSeriesView,
  type ChartSwatchKind,
  useChartActive,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import type { PartProps } from "../../hooks/use-part.js";
import { axisTexts, longestText } from "../../lib/chart-axis-math.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import { type IndexScaleKind, valueScale } from "../../lib/chart-scales.js";
import { curvePath } from "../../lib/chart-shapes.js";
import { type ChartSummaryText, summarizeSeries } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  colorOf,
  exactFormat,
  type LabelKey,
  type NumericKey,
  type Point,
  round,
} from "../../lib/chart-utils.js";
import {
  orderGroups,
  type PanelGroup,
  panelStyles,
  splitGroups,
} from "../../lib/small-multiples-data.js";
import { Button } from "../ui/button.js";
import { annotationReach, ChartAnnotations } from "./chart-annotations.js";
import {
  ChartGrid,
  ChartGuide,
  ChartIndexAxis,
  ChartValueAxis,
  type ChartValueAxisProps,
} from "./chart-axis.js";
import { ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame } from "./chart-frame.js";
import { ChartLegend, ChartLegendItem, ChartSwatch } from "./chart-legend.js";
import { ChartAreas, ChartLines, ChartPath } from "./chart-lines.js";
import { ChartPoints } from "./chart-points.js";

/** One line in every panel: the number field it reads, its name, and an optional colour. */
export type SmallMultiplesSeries<K extends string = string> = ChartSeries<K>;

export interface SmallMultiplesOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    "tooltip" | "rowWidth" | "idKey" | "legendPlacement" | "valueAxis"
  > {
  /** One row for each place on the index axis in each group. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  /** The field that splits the rows: each of its values gets a panel. */
  groupKey: LabelKey<T>;
  /** What each panel draws, mostly one. */
  series: readonly SmallMultiplesSeries<NumericKey<T>>[];
  /** Default "line". */
  chart?: "line" | "area" | "bar" | "step" | "points" | undefined;
  /**
   * One value axis for all, so that a line that is twice as high is twice as much; or for each panel its own, which shows
   * the shape of small groups, and says so. Default "shared".
   */
  scale?: "shared" | "own" | undefined;
  /** Whether the value axis has zero, or fits the data. Bars and areas always have it. Default "zero". */
  baseline?: "zero" | "data" | undefined;
  /** As the data has them, by name, by the last value, or by the change from the first to the last. Default "given". */
  order?: "given" | "name" | "last" | "change" | undefined;
  /** At most so many panels side by side. Default "auto": as many as fit, and at most 8. */
  columns?: number | "auto" | undefined;
  /** No panel gets narrower, unless the chart itself is. A CSS length. Default "10rem". */
  minWidth?: string | undefined;
  /** So many panels show, and a button brings as many again. Default 24. */
  max?: number | undefined;
  /** Draws the lines of all other groups in grey behind each. Only on a shared scale. Default false. */
  ghost?: boolean | undefined;
  /** The name of a group whose line stands in every panel, such as the average, in place of a panel of its own. */
  reference?: string | undefined;
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** The numbers: how many, a title, or none. */
  valueAxis?: Omit<ChartValueAxisProps, "side" | "placement"> | undefined;
  /** The name of the picked group. With it, `defaultValue` or `onValueChange` panels can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The button below. Default "Show {count} more" and "Show fewer". */
  moreLabel?: ((count: number) => string) | undefined;
  fewerLabel?: string | undefined;
  /** Stands above panels that each have their own scale. Default "Scales differ". */
  ownScaleLabel?: string | undefined;
  /** The grey lines in the legend. Default "All others". */
  ghostLabel?: string | undefined;
}

export type SmallMultiplesProps<T extends object = object> = SmallMultiplesOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<SmallMultiplesOwnProps<object>, "index" | "groupKey" | "series"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    groupKey: string;
    series: readonly SmallMultiplesSeries[];
  };

const slot = "small-multiples";
const plotHeights = {
  sm: "h-(--glowyx-small-multiples-height,--spacing(16))",
  md: "h-(--glowyx-small-multiples-height,--spacing(24))",
  lg: "h-(--glowyx-small-multiples-height,--spacing(36))",
} as const;
const tickCounts = { sm: 2, md: 3, lg: 4 } as const;
const grey = "color-mix(in oklab, var(--foreground, currentColor) 26%, transparent)";
/** The two keys can't meet in another way: no field's name begins with a number and a space. */
const keyOf = (group: number, series: string) => `${group} ${series}`;

interface PanelsProps {
  given: readonly PanelGroup[];
  /** The places in `given` of the groups that show, and of the reference. */
  shown: readonly number[];
  reference: number;
  series: readonly SmallMultiplesSeries[];
  chart: NonNullable<ErasedProps["chart"]>;
  swatch: ChartSwatchKind;
  zero: boolean;
  own: boolean;
  ghost: boolean;
  styles: ReturnType<typeof panelStyles>;
  current: number;
  picked: string | null;
  pick: ((name: string) => void) | undefined;
  options: Pick<
    ErasedProps,
    "annotations" | "axisFormat" | "format" | "grid" | "guide" | "indexAxis" | "valueAxis"
  >;
  write: (value: number | null) => string;
  text: Partial<ChartSummaryText> | undefined;
  /** Hands over what the cursor asks for places. */
  onView: (view: ChartFrameView) => void;
}

/** The value of a panel at the row one is on, or else at the last one, in place of a tooltip in each. */
function PanelValue({
  group,
  series,
  swatch,
  write,
  widths,
}: Pick<PanelsProps, "series" | "swatch" | "write"> & {
  group: PanelGroup;
  /** The characters of the longest value of each series. */
  widths: readonly number[];
}) {
  const { visible, series: all } = useChartFrame("SmallMultiples");
  const { row } = useChartActive("SmallMultiples");
  const at = row ?? visible[visible.length - 1] ?? -1;
  return (
    // The summary and the slider say it.
    <span
      data-slot={`${slot}-values`}
      aria-hidden="true"
      className="ms-auto flex flex-wrap justify-end gap-x-2 leading-5"
    >
      {series.map((item, s) =>
        all.some(({ index }) => index % series.length === s) ? (
          <span
            key={item.key}
            data-slot={`${slot}-value`}
            className="inline-flex items-center gap-1"
          >
            {series.length > 1 ? (
              <ChartSwatch swatch={swatch} index={s} color={item.color} />
            ) : null}
            {/* As wide as the longest, or a name beside it would break anew at every step. */}
            <bdi
              data-slot={`${slot}-value-text`}
              className="text-end text-muted-foreground tabular-nums"
              style={{ minWidth: `${widths[s] ?? 0}ch` }}
              suppressHydrationWarning
            >
              {write(group.values[s]?.[at] ?? null)}
            </bdi>
          </span>
        ) : null,
      )}
    </span>
  );
}

/** The name of the row whose values stand beside the names. */
function RowName() {
  const { rows, visible } = useChartFrame("SmallMultiples");
  const { row } = useChartActive("SmallMultiples");
  return (
    <span data-slot={`${slot}-row`} aria-hidden="true" className="ms-auto font-medium tabular-nums">
      {rows[row ?? visible[visible.length - 1] ?? -1]}
    </span>
  );
}

function ActiveDots() {
  const { series, values, y, x } = useChartFrame("SmallMultiples");
  const { row } = useChartActive("SmallMultiples");
  return series.map(({ key, index, color }) => {
    const value = row === null ? null : (values[index]?.[row] ?? null);
    return row === null || value === null ? null : (
      <span
        key={key}
        data-slot={`${slot}-active-dot`}
        aria-hidden="true"
        className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card [print-color-adjust:exact] forced-colors:bg-[CanvasText] print:hidden"
        style={{ ...colorOf(color), left: `${round(x(row))}%`, top: `${round(y(value))}%` }}
      />
    );
  });
}

/** A line through the values, with a gap where one is missing. Over bars it goes along the top of each. */
function lineOf(
  frame: ChartFrameView,
  values: readonly (number | null)[] | undefined,
  chart: PanelsProps["chart"],
): string {
  const runs: Point[][] = [[]];
  for (const row of frame.visible) {
    const value = values?.[row] ?? null;
    if (value === null) runs.push([]);
    else {
      const { from, to } = frame.extent(row);
      const y = frame.y(value);
      const ends = chart === "bar" ? [from, to] : [frame.x(row)];
      runs[runs.length - 1]?.push(...ends.map((x) => ({ x, y })));
    }
  }
  return runs
    .filter((run) => run.length > 1)
    .map((run) => curvePath(run, chart === "step" ? "step" : "linear"))
    .join("");
}

function Marks({ chart }: Pick<PanelsProps, "chart">) {
  const frame = useChartFrame("SmallMultiples");
  if (chart === "bar") return <ChartBars />;
  if (chart !== "points") {
    const curve = chart === "step" ? "step" : "linear";
    return (
      <>
        {chart === "area" ? <ChartAreas curve={curve} /> : null}
        <ChartLines curve={curve} />
      </>
    );
  }
  return (
    <ChartPoints
      size="sm"
      points={frame.series.flatMap(({ index, key }, s) =>
        frame.visible.flatMap((row) => {
          const value = frame.values[index]?.[row] ?? null;
          if (value === null) return [];
          return [{ id: `${key} ${row}`, series: s, x: frame.x(row), y: frame.y(value) }];
        }),
      )}
    />
  );
}

/**
 * What hears the pointer and the keys. It renders at every step of theirs, and the panels in it don't: with two dozen of
 * them for a year of days that would be a tenth of a second each time.
 */
function Stage({
  current,
  className,
  children,
}: {
  current: number;
  className: string;
  children: ReactNode;
}) {
  const { label, descriptionId, plotRef } = useChartFrame("SmallMultiples");
  const { cursor, own } = useChartActive("SmallMultiples");
  // The keyboard's panel comes into view. A pointer is on one that is.
  const walked = own && !cursor.byPointer;
  // biome-ignore lint/correctness/useExhaustiveDependencies: with every other panel
  useEffect(() => {
    if (!walked) return;
    plotRef.current?.querySelector("[data-current]")?.scrollIntoView?.({ block: "nearest" });
  }, [walked, current, plotRef]);
  return (
    <div
      ref={plotRef as RefObject<HTMLDivElement>}
      data-slot={`${slot}-view`}
      data-base-ui-swipe-ignore="x"
      className={cn("relative min-w-0 touch-pan-y touch-pinch-zoom [grid-area:plot]", className)}
      {...cursor.plot}
    >
      {/* The one stop for all panels. Unseen: the ring of the panel one is in stands for it. */}
      <input
        data-slot={`${slot}-cursor`}
        className="peer pointer-events-none absolute inset-x-0 top-0 m-0 h-6 w-full opacity-0 outline-none"
        aria-label={label}
        aria-describedby={descriptionId}
        suppressHydrationWarning
        {...cursor.input}
      />
      {children}
    </div>
  );
}

function Panels({
  given,
  shown,
  reference,
  series,
  chart,
  swatch,
  zero,
  own,
  ghost,
  styles,
  current,
  picked,
  pick,
  options,
  write,
  text,
  onView,
}: PanelsProps) {
  const id = useId();
  const frame = useChartFrame("SmallMultiples");
  const { visible, rows } = frame;
  const { valueAxis = {}, indexAxis, annotations = [], grid, guide } = options;
  useIsomorphicLayoutEffect(() => {
    onView(frame);
  });

  const all = shown.map((group) => (given[group] as PanelGroup).values);
  const others = ghost ? given.map(({ values }) => lineOf(frame, values[0], chart)).join("") : "";
  const styleOf = (group: number): ChartSeriesView[] =>
    series.flatMap((item, s) => {
      const found = frame.series[group * series.length + s];
      // Every panel begins with the first colour again.
      return found && !found.hidden
        ? [{ ...found, ...seriesStyle(s, item.color), label: item.label }]
        : [];
    });
  const referenceValues = given[reference]?.values[0];

  const views = shown.map((group): ChartFrameView => {
    const panel = { ...frame, label: given[group]?.name ?? "", series: styleOf(group) };
    if (!own) return panel;
    const scale = valueScale(
      [
        ...panel.series.map(({ index }) => frame.values[index]),
        ...(referenceValues ? [referenceValues] : []),
      ]
        .flatMap((list) => visible.map((row) => list?.[row] ?? null))
        .concat(annotationReach(annotations, frame.readLevel)),
      { baseline: zero ? "zero" : "data", ticks: valueAxis.ticks },
    );
    const y = (value: number) => (valueAxis.reverse ? scale.at(value) : 100 - scale.at(value));
    const texts = axisTexts(
      scale.ticks,
      "linear",
      frame.locale,
      options.format,
      options.axisFormat,
    );
    const base = () => Math.min(scale.domain[1], Math.max(scale.domain[0], 0));
    return {
      ...panel,
      y,
      base,
      point: (row, value) => ({ x: frame.x(row), y: y(value) }),
      spanAt: (s, row) => {
        const value = frame.values[s]?.[row] ?? null;
        return value === null ? null : { from: base(), to: value };
      },
      valueScales: { start: scale, end: null },
      ticks: scale.ticks.map((value, i) => ({ value, place: y(value), text: texts[i] ?? "" })),
    };
  });
  // One room for all, so that the plots of a column begin at one place.
  const gutter =
    own && !valueAxis.hidden
      ? `calc(${longestText(views.flatMap(({ ticks }) => ticks.map((tick) => tick.text))) + 1}ch + 0.5rem)`
      : undefined;

  return (
    <Stage
      current={current}
      className={cn(styles.name, pick && "cursor-(--glowyx-cursor-action,pointer)")}
    >
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: styles.name, precedence: "default" }}>{styles.css}</style>
      <ul
        // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
        role="list"
        aria-label={frame.label}
        data-slot={`${slot}-list`}
        // The plots don't mirror, and so the first one stands at the left too, beside the numbers. Texts go by the page.
        className="list-none items-end [direction:ltr] pb-(--chart-foot) peer-focus-visible:[&_[data-current]>[data-ring]]:outline-hidden peer-focus-visible:[&_[data-current]>[data-ring]]:ring-(length:--glowyx-ring-width,3px)"
      >
        {shown.map((group, i) => {
          const panel = given[group] as PanelGroup;
          const { name } = panel;
          const selected = pick !== undefined && picked === name;
          const [nameId, wordsId] = [`${id}-${i}-name`, `${id}-${i}-words`];
          const words = summarizeSeries(
            visible.map((row) => rows[row] as string),
            series,
            (all[i] ?? []).map((list) => visible.map((row) => list[row] ?? null)),
            { formatValue: write, text, reverse: valueAxis.reverse },
          );
          return (
            <li
              key={name}
              data-slot={`${slot}-panel`}
              data-panel={i}
              data-current={i === current ? "" : undefined}
              data-selected={selected ? "" : undefined}
              className="relative min-w-0 scroll-my-6 rtl:[direction:rtl]"
            >
              <span
                data-slot={`${slot}-ring`}
                data-ring=""
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute -inset-1.5 rounded-md ring-ring",
                  selected &&
                    "bg-primary/6 outline outline-primary/50 [print-color-adjust:exact] forced-colors:outline-2 forced-colors:outline-[Highlight]",
                )}
              />
              <figure
                data-slot={`${slot}-figure`}
                aria-labelledby={nameId}
                aria-describedby={wordsId}
                className="relative flex flex-col gap-2"
              >
                <div
                  data-slot={`${slot}-header`}
                  className="flex flex-wrap items-end justify-between gap-x-2"
                >
                  {pick ? (
                    <button
                      type="button"
                      id={nameId}
                      // The slider is the one Tab stop, and picks with Enter. This is for a screen reader on a phone.
                      tabIndex={-1}
                      aria-pressed={selected}
                      data-slot={`${slot}-name`}
                      className="wrap-anywhere -my-1 min-h-6 min-w-0 cursor-(--glowyx-cursor-action,pointer) rounded-sm text-start font-medium text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                      onClick={(event) => {
                        // The plot around it picks too.
                        event.stopPropagation();
                        pick(name);
                      }}
                    >
                      {name}
                    </button>
                  ) : (
                    <span
                      id={nameId}
                      data-slot={`${slot}-name`}
                      className="wrap-anywhere min-w-0 font-medium text-sm"
                    >
                      {name}
                    </span>
                  )}
                  <ChartContext.Provider value={views[i] as ChartFrameView}>
                    <PanelValue
                      group={panel}
                      series={series}
                      swatch={swatch}
                      write={write}
                      widths={panel.values.map((list) => longestText(list.map(write)))}
                    />
                  </ChartContext.Provider>
                </div>
                <div
                  data-slot={`${slot}-plot`}
                  className={cn("@container relative", plotHeights[frame.size])}
                  style={
                    {
                      marginLeft: gutter,
                      "--chart-gutter": gutter,
                      "--chart-width": "100cqi",
                    } as object
                  }
                >
                  <ChartContext.Provider value={views[i] as ChartFrameView}>
                    <div
                      data-slot={`${slot}-marks`}
                      className="pointer-events-none absolute inset-0"
                      style={{ "--chart-foot": "0px" } as object}
                    >
                      <ChartGrid {...grid} />
                      <ChartAnnotations items={annotations} layer="back" />
                      {others ? (
                        <svg
                          aria-hidden="true"
                          data-slot={`${slot}-ghosts`}
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="absolute inset-0 size-full overflow-visible"
                        >
                          <path
                            data-slot={`${slot}-ghost`}
                            d={others}
                            stroke={grey}
                            className="fill-none [vector-effect:non-scaling-stroke] forced-colors:stroke-[GrayText]"
                          />
                        </svg>
                      ) : null}
                      <Marks chart={chart} />
                      {referenceValues ? (
                        <ChartPath
                          d={lineOf(views[i] as ChartFrameView, referenceValues, chart)}
                          color="var(--foreground, currentColor)"
                          dash={seriesStyle(series.length).dash}
                          strokeWidth={1.5}
                        />
                      ) : null}
                      <ChartAnnotations items={annotations} layer="front" />
                      <ChartGuide show={guide} />
                      {chart === "bar" ? null : <ActiveDots />}
                      <ChartValueAxis hidden={valueAxis.hidden} />
                    </div>
                    {/* It hangs below the panel: where it shows, no panel stands under this one. */}
                    <div
                      data-slot={`${slot}-foot`}
                      className="pointer-events-none absolute inset-x-0 top-full h-(--chart-foot)"
                    >
                      <ChartIndexAxis {...indexAxis} />
                    </div>
                  </ChartContext.Provider>
                </div>
                <p
                  id={wordsId}
                  data-slot={`${slot}-summary`}
                  className="sr-only"
                  suppressHydrationWarning
                >
                  {words}
                </p>
              </figure>
            </li>
          );
        })}
      </ul>
    </Stage>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function SmallMultiples(
  {
    data,
    index,
    groupKey,
    series,
    chart = "line",
    scale = "shared",
    baseline = "zero",
    order = "given",
    columns = "auto",
    minWidth = "10rem",
    max = 24,
    ghost = false,
    reference,
    indexScale = "label",
    value,
    defaultValue,
    onValueChange,
    hiddenSeries,
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    legend,
    moreLabel = (count) => `Show ${count} more`,
    fewerLabel = "Show fewer",
    ownScaleLabel = "Scales differ",
    ghostLabel = "All others",
    size = "md",
    format,
    axisFormat,
    locale: givenLocale,
    timeZone = "UTC",
    noValueLabel = "No data",
    valueAxis,
    indexAxis,
    annotations,
    grid,
    guide,
    text,
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const { rows, names, groups } = splitGroups(data, {
    index,
    groupKey,
    keys: series.map(({ key }) => key),
    kind: indexScale,
    locale,
    timeZone,
  });
  // The colours, the legend and the table go by the order of the panels.
  const given = orderGroups(groups, order, locale);
  const referenceAt =
    reference === undefined ? -1 : given.findIndex(({ name }) => name === reference);
  const panels = given.flatMap((_, i) => (i === referenceAt ? [] : [i]));
  const own = scale === "own";
  const zero = baseline === "zero" || chart === "bar" || chart === "area";
  const bars = chart === "bar";

  const step = Math.max(1, Math.floor(max));
  const [added, setAdded] = useState(0);
  const shown = panels.slice(0, step + added);
  const rest = panels.length - shown.length;

  const numbers = exactFormat(
    given.flatMap(({ values }) => values.flat()),
    locale,
    format,
  );
  const write = (number: number | null) =>
    number === null ? noValueLabel : numbers.format(number);

  const [hidden, setHidden] = useOwnState(hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange);
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const pick = (name: string) => setPicked(name === picked ? null : name);

  // The panel one is in, and the row where one came into it: there its name is said, and not again at every row.
  const [place, setPlace] = useState<{ name: string | undefined; row: number }>({
    name: undefined,
    row: rows.length - 1,
  });
  const nameAt = (i: number) => given[shown[i] ?? -1]?.name;
  const found = shown.findIndex((group) => given[group]?.name === place.name);
  const current = Math.max(0, found);
  // The cursor asks where a press is and picks there in one go, before a render.
  const latest = useRef(current);
  useIsomorphicLayoutEffect(() => {
    latest.current = current;
  });
  const go = (i: number, row: number) => {
    if (i === latest.current && found >= 0) return;
    latest.current = i;
    setPlace({ name: nameAt(i), row });
  };
  const view = useRef<ChartFrameView | null>(null) as { current: ChartFrameView | null };

  const options = {
    annotations,
    axisFormat,
    format,
    grid,
    guide,
    indexAxis: { labels: "ends", ...indexAxis } as const,
    valueAxis: { ticks: tickCounts[size], ...valueAxis },
  };
  const styles = panelStyles(shown.length, columns, minWidth, own);
  // Both are lines of the first series. While that is hidden the scale doesn't reach them, and they go too.
  const first = series[0];
  const withFirst = first !== undefined && !hidden.includes(first.key);
  const withReference = withFirst && referenceAt >= 0;
  const withGhost = withFirst && ghost && !own;
  const extras = [
    ...(withReference
      ? [
          {
            key: "reference",
            label: reference ?? "",
            color: "var(--foreground, currentColor)",
            swatch: "line" as const,
          },
        ]
      : []),
    ...(withGhost
      ? [{ key: "ghost", label: ghostLabel, color: grey, swatch: "cell" as const }]
      : []),
  ];
  const named = legend ?? (series.length > 1 || extras.length > 0);
  const swatch = bars ? "bar" : chart === "points" ? "point" : chart === "area" ? "area" : "line";

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      // With the reference alone there is nothing to hold against it.
      data={panels.length > 0 ? rows : []}
      index={index as never}
      indexScale={indexScale}
      rowText={(row) => names[row] ?? ""}
      series={given.flatMap(({ name }, g) =>
        series.map(({ key, label }) => ({
          key: keyOf(g, key) as never,
          label: series.length > 1 ? `${name}, ${label}` : name,
        })),
      )}
      values={given.flatMap(({ values }) => values)}
      mode={bars ? "band" : "point"}
      baseline={zero ? "zero" : "data"}
      legend={false}
      tooltip={false}
      size={size}
      format={format}
      axisFormat={axisFormat}
      locale={givenLocale}
      timeZone={timeZone}
      noValueLabel={noValueLabel}
      annotations={annotations}
      text={text}
      indexAxis={options.indexAxis}
      // Each panel with its own numbers has its own room for them.
      valueAxis={own ? { ...options.valueAxis, hidden: true } : options.valueAxis}
      hiddenSeries={given.flatMap((_, g) => hidden.map((key) => keyOf(g, key)))}
      cursor={{
        locate: ({ element, x }) => {
          const frame = view.current;
          const panel = element()?.closest<HTMLElement>("[data-panel]");
          const plot = panel?.querySelector(`[data-slot="${slot}-plot"]`);
          const outer = frame?.plotRef.current;
          if (!frame || !plot || !outer) return null;
          const box = plot.getBoundingClientRect();
          const across = (x + outer.getBoundingClientRect().left - box.left) / box.width;
          const row = frame.indexScale.nearest(across * 100);
          if (row !== null) go(Number(panel?.dataset.panel), row);
          return row;
        },
        step: (row, key) => {
          const by = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
          if (by === 0) return null;
          const next = current + by;
          if (next >= 0 && next < shown.length) go(next, row);
          return row;
        },
        textAt: (row) => {
          const group = given[shown[current] ?? -1];
          const said = series.flatMap(({ key, label }, s) =>
            hidden.includes(key)
              ? []
              : [
                  `${series.length > 1 ? `${label} ` : ""}${write(group?.values[s]?.[row] ?? null)}`,
                ],
          );
          if (withReference) {
            said.push(`${reference} ${write(given[referenceAt]?.values[0]?.[row] ?? null)}`);
          }
          if (picks && picked === group?.name) said.push(text?.selected ?? "selected");
          const at = `${names[row] ?? ""}: ${said.join(", ")}`;
          return row === place.row ? `${group?.name ?? ""}, ${at}` : at;
        },
        onPick: picks
          ? () => {
              const name = nameAt(latest.current);
              if (name !== undefined) pick(name);
            }
          : undefined,
      }}
      // As high as the panels are.
      className={cn("h-auto [&>[data-slot=small-multiples-stage]]:basis-auto!", className)}
    >
      <div
        data-slot={`${slot}-bar`}
        className="mb-3 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground [grid-area:above]"
      >
        {named ? (
          <ChartLegend
            series={series}
            swatch={swatch}
            mode={legend === "toggle" ? "toggle" : "static"}
            hidden={hidden}
            onHiddenChange={setHidden}
            label={text?.legend}
          />
        ) : null}
        {/* Never buttons: they go with the first series. As in a legend, the slider and the table name them. */}
        {(named ? extras : []).map((item, i) => (
          <span
            key={item.key}
            data-slot={`${slot}-extra`}
            aria-hidden="true"
            className="flex min-w-0"
          >
            <ChartLegendItem item={item} index={series.length + i} swatch={swatch} />
          </span>
        ))}
        {own ? <span data-slot={`${slot}-own-scale`}>{ownScaleLabel}</span> : null}
        <RowName />
      </div>
      <Panels
        given={given}
        shown={shown}
        reference={withReference ? referenceAt : -1}
        series={series}
        chart={chart}
        swatch={swatch}
        zero={zero}
        own={own}
        ghost={withGhost}
        styles={styles}
        current={current}
        picked={picked}
        pick={picks ? pick : undefined}
        options={options}
        write={write}
        text={text}
        onView={(frame) => {
          view.current = frame;
        }}
      />
      {panels.length > step ? (
        <Button
          variant="outline"
          size="sm"
          className="mt-4 justify-self-center print:hidden"
          onClick={() => setAdded(rest > 0 ? added + step : 0)}
        >
          {rest > 0 ? moreLabel(Math.min(rest, step)) : fewerLabel}
        </Button>
      ) : null}
      {children}
    </ChartFrame>
  );
});

/** The same small chart once for each group, on shared axes. */
export const SmallMultiples = Chart as unknown as <T extends object>(
  props: SmallMultiplesProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
