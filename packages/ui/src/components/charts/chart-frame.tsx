"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ChartActiveContext,
  type ChartActiveView,
  type ChartAxisSide,
  ChartContext,
  type ChartContribution,
  type ChartDetail,
  type ChartFrameMark,
  type ChartFrameView,
  type ChartGivenDetail,
  ChartGroupContext,
  type ChartIndexTick,
  ChartPanelContext,
  type ChartSeriesView,
  type ChartSwatchKind,
  type ChartTick,
  useChartActive,
  useChartFrame,
  useOwnState,
  usePanelHandle,
} from "../../hooks/chart-context.js";
import {
  type ChartCursorKey,
  type ChartPointer,
  nearestPoint,
  useChartCursor,
} from "../../hooks/use-chart-cursor.js";
import { type ChartRange, spanOfRows, useChartRange } from "../../hooks/use-chart-range.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { alignedScales, axisTexts, footHeight, longestText } from "../../lib/chart-axis-math.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import {
  type IndexScaleKind,
  type IndexScaleRow,
  indexScale as placeRows,
  valueScale as scaleOf,
  type ValueScaleKind,
  type ValueScaleOptions,
} from "../../lib/chart-scales.js";
import type { StackSpan } from "../../lib/chart-shapes.js";
import { percentile } from "../../lib/chart-stats.js";
import { type ChartSummaryText, fillTemplate, summarizeSeries } from "../../lib/chart-summary.js";
import {
  formatTime,
  readTime,
  type TimeValue,
  timeTickTexts,
  timeUnit,
} from "../../lib/chart-time.js";
import {
  colorOf,
  exactFormat,
  type LabelKey,
  labelledIndices,
  labelOf,
  type NumericKey,
  readValue,
  round,
  valueFormat,
} from "../../lib/chart-utils.js";
import {
  AnnotationList,
  annotationReach,
  annotationTexts,
  type ChartAnnotation,
  ChartAnnotations,
  type PlacedAnnotation,
  placeAnnotations,
} from "./chart-annotations.js";
import {
  ChartGrid,
  type ChartGridProps,
  ChartGuide,
  type ChartGuideProps,
  ChartIndexAxis,
  type ChartIndexAxisProps,
  ChartValueAxis,
  type ChartValueAxisProps,
} from "./chart-axis.js";
import {
  ChartFigure,
  type ChartFigureProps,
  type ChartTableView,
  chartHeights,
} from "./chart-figure.js";
import { ChartLegend, ChartSwatch } from "./chart-legend.js";
import { ChartTooltip, type ChartTooltipOptions } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";

// People draw their marks with these two. The rest of that file is between our own parts.
export { useChartActive, useChartFrame };

// Physical sides: ml-[calc(var(--chart-gutter)+var(--chart-names-start))] mr-[calc(var(--chart-gutter-end)+var(--chart-names-end))]. A plot runs from left to right on every page, with its value axis on the left.

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** The words a chart writes itself, for another language. Places in braces are filled in. */
export interface ChartFrameText extends ChartSummaryText {
  /** The sum of a row. Default "Total". */
  total: string;
  /** At the end of a long tooltip. Default "{count} more". */
  moreSeries: string;
  /** At the end of the hidden table when it is cut. Default "{count} more rows". */
  moreRows: string;
  /** The legend's name. Default "Series". */
  legend: string;
  /** Default "Show all {count}" and "Show fewer", for more than eight names in the legend. */
  showAll: string;
  showFewer: string;
  /** The button below a chart whose rows can be picked. Default "Select {name}" and "Deselect {name}". */
  select: string;
  deselect: string;
  /** Stands there before anybody was on a row. Default "Point at a row to select it". */
  choose: string;
  /** What the slider adds on the picked row. Default "selected". */
  selected: string;
  /** Stands in the plot when the reader has switched off all series. Default "Every series is switched off". */
  allHidden: string;
  /** Said when the reader shows another part of the data. Default "Showing {from} to {to}, {count} of {total}". */
  range: string;
  /** The two ends of a shaded band. Default "{from} to {to}". */
  between: string;
  /** The columns of the hidden table above 500 rows. Default "Series", "Values", "Lowest", "Median" and "Highest". */
  series: string;
  values: string;
  lowest: string;
  median: string;
  highest: string;
}

const english: Omit<ChartFrameText, keyof ChartSummaryText> = {
  total: "Total",
  moreSeries: "{count} more",
  moreRows: "{count} more rows",
  legend: "Series",
  showAll: "Show all {count}",
  showFewer: "Show fewer",
  select: "Select {name}",
  deselect: "Deselect {name}",
  choose: "Point at a row to select it",
  selected: "selected",
  allHidden: "Every series is switched off",
  range: "Showing {from} to {to}, {count} of {total}",
  between: "{from} to {to}",
  series: "Series",
  values: "Values",
  lowest: "Lowest",
  median: "Median",
  highest: "Highest",
};

/** What every chart with axes takes, whatever it draws. All but the callbacks is plain data. */
export interface ChartBaseProps<T extends object = object> extends ChartFigureProps {
  /** Names the series: as text, or as buttons that switch them ("toggle"). Default true for more than one. */
  legend?: boolean | "toggle" | undefined;
  /** Default "top". "end" is beside the plot, or below it in a narrow place. */
  legendPlacement?: "top" | "bottom" | "end" | undefined;
  /** What stands beside the row one is on, and how. Default true. */
  tooltip?: boolean | ChartTooltipOptions | undefined;
  /** The names of the rows: which show, a title, an angle, groups and pictures. */
  indexAxis?: ChartIndexAxisProps | undefined;
  /** The numbers: their side, a title, how many, or none. */
  valueAxis?: ChartValueAxisProps | undefined;
  /** Default lines at the values. */
  grid?: ChartGridProps | undefined;
  /** The lines from the row one is on: at the row, at its value, both or none. Default "index". */
  guide?: ChartGuideProps["show"] | undefined;
  /** At least this wide for each row, such as "3rem". A plot that needs more scrolls sideways, under axes that stay. */
  rowWidth?: string | undefined;
  /** Whether it takes part in a Chart Group around it. Default true. */
  group?: boolean | undefined;
  /** How the axis writes its values, where that isn't short enough. Default `format`, compact. */
  axisFormat?: Intl.NumberFormatOptions | undefined;
  /** Whose clock and calendar a time axis shows, as an IANA name. Default "UTC". */
  timeZone?: string | undefined;
  /** Targets, limits, shaded stretches, events and notes. */
  annotations?: readonly ChartAnnotation[] | undefined;
  /** The part of the index axis that shows: row numbers, milliseconds or numbers. Null is all. */
  range?: ChartRange | undefined;
  defaultRange?: ChartRange | undefined;
  onRangeChange?: ((range: ChartRange) => void) | undefined;
  /** The keys of the series that are switched off. */
  hiddenSeries?: readonly string[] | undefined;
  defaultHiddenSeries?: readonly string[] | undefined;
  onHiddenSeriesChange?: ((keys: readonly string[]) => void) | undefined;
  /** The picked row, by its text in the index field or by `idKey`. With it or `onValueChange` rows can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The field that tells rows apart, where two have the same text. Default the index field. */
  idKey?: LabelKey<T> | undefined;
  /** The chart's own words, in another language. */
  text?: Partial<ChartFrameText> | undefined;
  /** What is added to the chart, such as a brush. */
  children?: ReactNode | undefined;
}

export interface ChartFrameSeries<K extends string = string> {
  key: K;
  label: string;
  /** Any CSS colour. Default the chart colour of its place. */
  color?: string | undefined;
  /** For a series with a unit of its own. Default the chart's. */
  format?: Intl.NumberFormatOptions | undefined;
  /** Default "start". */
  axis?: ChartAxisSide | undefined;
  /** Default the chart's. */
  swatch?: ChartSwatchKind | undefined;
  /** Background: thin, grey, and left out of the tooltip. Default false. */
  muted?: boolean | undefined;
}

/** What a chart tells the frame. A page that uses a finished chart sees none of these. */
export interface ChartFrameOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** What the data-slots of its parts begin with. Default "chart-frame". */
  slot?: string | undefined;
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  series: readonly ChartFrameSeries<NumericKey<T>>[];
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** How a number on the index axis is written. */
  indexFormat?: Intl.NumberFormatOptions | undefined;
  /**
   * From where to where each row goes on an axis of times or numbers: the edges of a histogram's bins, or periods of
   * unequal length. The axis then runs from the first edge to the last, and bars, guide and tooltip take the whole
   * stretch. A row without `rowText` is called by its two edges.
   */
  extents?: readonly (readonly [from: TimeValue, to: TimeValue] | null)[] | undefined;
  /** Where the index axis has its ticks, in place of round numbers: the edges of the bins, or some of the rows' names. */
  indexTicks?: readonly TimeValue[] | undefined;
  /**
   * The name of a row in full, where the axis has a short one: for the tooltip, the slider, the table, the summary and
   * the button below. Default what the axis writes.
   */
  rowText?: ((row: number) => string) | undefined;
  /**
   * What the values are: plain numbers, numbers on a scale of powers, or times ("time"), whose axis goes from the first to
   * the last. Default "linear".
   */
  valueScale?: ValueScaleKind | undefined;
  /** Whether the value axis always has zero, or fits the data. Bars and areas need zero. Default "zero". */
  baseline?: "zero" | "data" | undefined;
  /** The ends of the value axis. */
  min?: number | undefined;
  max?: number | undefined;
  /** Rows as points from edge to edge, or as bands with room beside them, for bars. Default "point". */
  mode?: "point" | "band" | undefined;
  /** "horizontal" has the rows below each other, and is as high as they need. Default "vertical". */
  orientation?: "vertical" | "horizontal" | undefined;
  /** In a horizontal chart: the height of each row in rem, the same for all or each its own. Default by its bars. */
  rowHeight?: number | ((row: number) => number) | undefined;
  /**
   * Room beside the plot for the names that ChartEndLabels writes there: the names, or how many characters. Each side takes
   * at most 30% of a narrow chart. With both, the start side goes in one under 28rem, and in a horizontal chart always.
   */
  gutters?:
    | {
        start?: readonly string[] | number | undefined;
        end?: readonly string[] | number | undefined;
      }
    | undefined;
  /**
   * The axis of the series with `axis: "end"`. Both have their zero on one line unless `align` is "free". Each title then
   * begins with the samples of the series that are read there, which an empty one shows alone, and an axis goes while none
   * of its series shows.
   */
  secondAxis?:
    | {
        min?: number | undefined;
        max?: number | undefined;
        title?: string | undefined;
        format?: Intl.NumberFormatOptions | undefined;
        align?: "zero" | "free" | undefined;
      }
    | undefined;
  /** The sample of a series in the legend and the tooltip: what the chart draws. Default "line". */
  swatch?: ChartSwatchKind | undefined;
  /** Numbers of the chart's own, one list for each series, in place of the data's fields. */
  values?: readonly (readonly (number | null)[])[] | undefined;
  /**
   * From where to where each value is drawn, for stacks, floating bars and ranges: for each of the `shown` places in
   * `series` a list with one span for each row.
   */
  spans?: ((shown: readonly number[]) => readonly (readonly (StackSpan | null)[])[]) | undefined;
  /** Whether the `spans` lie on one another. An average or a trend is then one of the whole. Default false. */
  stacked?: boolean | undefined;
  /** How a place on the value axis is written where it isn't one of the values: `{ style: "percent" }` for shares. */
  levelFormat?: Intl.NumberFormatOptions | undefined;
  /** More values that the axis has to reach, such as the ends of error bars. */
  reach?: readonly number[] | undefined;
  /** Adds the sum of a row to tooltip, slider and table. Default false. */
  total?: boolean | undefined;
  /**
   * What stands after a value in grey, in the tooltip, the slider and the table, such as its share. `shown` are the
   * places of the series that count: those that aren't hidden, and for the table all.
   */
  noteAt?:
    | ((series: number, row: number, shown: readonly number[]) => string | undefined)
    | undefined;
  /**
   * The lines of the tooltip and the slider, in place of the series' values. `shown` are the places of the series that
   * aren't hidden. A line with the place of its series as `series` gets its swatch, and goes when that one is hidden. Of
   * more lines than the tooltip's `max` the first stay.
   */
  details?: ((row: number, shown: readonly number[]) => readonly ChartGivenDetail[]) | undefined;
  /** The hidden table, in place of one with the series' values. */
  table?: ChartTableView | undefined;
  /** A sentence after the summary, or with `summaryText` in its place. */
  summaryNote?: string | undefined;
  /** Write your own where "highest" and "from … to …" say little, as in a ranking. */
  summaryText?: string | ((shown: readonly number[]) => string) | undefined;
  /** The key of the series that stands out while the others fade. One in the legend that is pointed at goes first. */
  emphasis?: string | null | undefined;
  /** The dots on lines and areas at the row one is on. Leave them out where the chart marks it itself. Default true. */
  activeDots?: boolean | undefined;
  /**
   * The marks that the reader walks and picks, where a row has several or a mark belongs to no series: the bars of a plan,
   * the cells of a grid. A pointer means the nearest within 24px. Left and Right go to the nearest mark of the next row,
   * and Up and Down stay in the row; in a horizontal chart the other way round. `value` is then a mark's `id`.
   */
  marks?: ((frame: ChartFrameView) => readonly ChartFrameMark[]) | undefined;
  /**
   * Which row a pointer means: the nearest along the index axis, or the row whose mark is nearest, within 24px, whose
   * series `useChartActive` then has. Default "index".
   */
  pointer?: "index" | "mark" | undefined;
  /**
   * The cursor's own ways, in row numbers, or with `marks` in places of that list. `locate` gets the pointer in pixels of
   * the plot. `series` lets Up and Down go through the series of a row, by where they lie on the screen, and from the last
   * back to all of them; in a horizontal chart Left and Right do. The slider then says the one, and the others fade.
   * `holds` keeps a pointer that rests on its row while others come and go, for a chart that moves by itself: when the row
   * goes, nothing shows until the pointer moves. Without it the pointer stays at its place among the rows.
   */
  cursor?:
    | {
        locate?: ((pointer: ChartPointer) => number | null) | undefined;
        step?: ((from: number, key: ChartCursorKey) => number | null) | undefined;
        textAt?:
          | ((row: number, shown: readonly number[], series: number | null) => string)
          | undefined;
        start?: number | null | undefined;
        onPick?: ((row: number, series: number | null) => void) | undefined;
        series?: boolean | undefined;
        holds?: boolean | undefined;
      }
    | undefined;
}

export type ChartFrameProps<T extends object = object> = ChartFrameOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported frame is cast back to its generic form. */
type ErasedProps = Omit<ChartFrameOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly ChartFrameSeries[];
    idKey?: string | undefined;
  };

/** What ChartPlot draws besides the marks. The frame hands it over, so that a chart only gives the marks. */
interface Look {
  indexAxis: ChartIndexAxisProps;
  groups: readonly string[] | undefined;
  valueAxis: ChartValueAxisProps;
  /** Whether only the second value axis has series to read. */
  isAlone: boolean;
  grid: ChartGridProps;
  guide: ChartGuideProps["show"];
  tooltip: ChartTooltipOptions | null;
  annotations: readonly ChartAnnotation[];
  text: ChartFrameText;
  rowWidth: string | undefined;
  /** The height in rem of all rows in sight, in a horizontal chart. */
  rowsHeight: number;
  /** The room for names beside the plot, as CSS lengths. */
  namesStart: string | null;
  namesEnd: string | null;
  activeDots: boolean;
  allHidden: boolean;
  resolve(details: readonly ChartGivenDetail[]): ChartDetail[];
  /** The height in rem that the plot keeps beside a legend. 0 without one, where the figure's height is the caller's. */
  least: number;
  /** The width of the axes in characters, and the height of the one below in rem. */
  gutter: number;
  gutterEnd: number;
  foot: number;
  pointer: "index" | "mark";
  cursor: NonNullable<ErasedProps["cursor"]>;
  startsAtEnd: boolean;
  /** The id of the mark the reader is on, which outlasts a spell without rows. */
  place: RefObject<string | null>;
  /** Names the series that the arrow keys are on, or null. */
  setLit(key: string | null): void;
  /** Refs that the plot sets, and the cursor reads. */
  innerRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
}
const LookContext = createContext<Look | null>(null);

function useLook(): Look {
  const look = useContext(LookContext);
  if (!look) throw new Error("ChartPlot has to stand inside a ChartFrame.");
  return look;
}

const tickCounts = { sm: 3, md: 4, lg: 6 } as const;
/** The heights of chart-figure with the button for a picked row below, which the plot would have to make room for. */
const withAction = {
  sm: "h-[calc(var(--glowyx-chart-frame-height,--spacing(40))+--spacing(11))]",
  md: "h-[calc(var(--glowyx-chart-frame-height,--spacing(64))+--spacing(11))]",
  lg: "h-[calc(var(--glowyx-chart-frame-height,--spacing(96))+--spacing(11))]",
} as const;
/** The height of a row in rem, in a horizontal chart. */
const rowHeights = { sm: 1.5, md: 2.25, lg: 3 } as const;
/** The height in rem that a plot with a legend keeps, however many names that has: the figure then grows. */
const leastHeights = { sm: 4.5, md: 6, lg: 8 } as const;
/** Above this many rows the hidden table has one row for each series. */
const FULL_TABLE = 500;
/** Most names on an axis that a browser measures. */
const MOST_LABELS = 60;

const Frame = forwardRef<HTMLElement, ErasedProps>(function ChartFrame(
  {
    slot = "chart-frame",
    data,
    index,
    series: given,
    indexScale: indexKind = "label",
    indexFormat,
    extents,
    indexTicks: ownTicks,
    rowText,
    valueScale: valueKind = "linear",
    baseline = "zero",
    min,
    max,
    mode = "point",
    orientation = "vertical",
    rowHeight,
    gutters,
    secondAxis,
    swatch = "line",
    values: givenValues,
    spans: spansOf,
    stacked = false,
    levelFormat,
    reach = [],
    total = false,
    noteAt,
    details: ownDetails,
    table: ownTable,
    summaryNote,
    summaryText,
    emphasis: givenEmphasis = null,
    activeDots = true,
    marks: marksOf,
    pointer = "index",
    cursor = {},
    legend,
    legendPlacement = "top",
    tooltip = true,
    indexAxis = {},
    valueAxis = {},
    grid = {},
    guide = "index",
    rowWidth,
    group = true,
    axisFormat,
    timeZone = "UTC",
    annotations = [],
    range: givenRange,
    defaultRange,
    onRangeChange,
    hiddenSeries,
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    value,
    defaultValue,
    onValueChange,
    idKey,
    text: ownText,
    children,
    size = "md",
    format,
    locale,
    indexLabel,
    noValueLabel = "No data",
    animate = "change",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const id = useId();
  const resolved = useFormatLocale(locale);
  const panel = useContext(ChartPanelContext);
  const outerGroup = useContext(ChartGroupContext);
  const groupValue = group ? outerGroup : null;
  const text = { ...english, ...ownText } as ChartFrameText;
  const upright = orientation === "vertical";
  const tooltipOptions = tooltip === true ? {} : tooltip || null;
  const hasTotal = total || tooltipOptions?.total === true;

  const [hidden, setHidden] = useOwnState(
    hiddenSeries ?? panel?.hiddenSeries ?? groupValue?.hiddenSeries,
    defaultHiddenSeries,
    (keys) => {
      onHiddenSeriesChange?.(keys);
      panel?.onHiddenSeriesChange?.(keys);
      groupValue?.onHiddenSeriesChange?.(keys);
    },
  );
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const [pointedKey, setEmphasis] = useState<string | null>(null);
  /** The series that the arrow keys are on, apart from that of a pointer: each lets go of its own only. */
  const [litKey, setLit] = useState<string | null>(null);
  const [added, setAdded] = useState<ReadonlyMap<string, ChartContribution>>(() => new Map());
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const contribute = useRef((part: string, contribution: ChartContribution | null) => {
    setAdded((before) => {
      if (!contribution && !before.has(part)) return before;
      const next = new Map(before);
      if (contribution) next.set(part, contribution);
      else next.delete(part);
      return next;
    });
  }).current;

  const placeRef = useRef<string | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const addPlotHandlers = useRef<ChartFrameView["addPlotHandlers"]>((handlers, options) => {
    const plot = plotRef.current;
    const list = Object.entries(handlers) as [string, EventListener][];
    // While capturing: React hears an event only when it has come all the way up to the root.
    const how = { capture: true, ...options };
    for (const [name, handler] of list) plot?.addEventListener(name, handler, how);
    return () => {
      for (const [name, handler] of list) plot?.removeEventListener(name, handler, how);
    };
  }).current;

  // The rows and where they stand.
  const raw = data.map((row) => (row as Record<string, unknown>)[index]);
  const readAt = (at: TimeValue) => {
    if (indexKind === "time") return readTime(at, timeZone);
    const number = at === "" ? Number.NaN : Number(at);
    return Number.isFinite(number) ? number : null;
  };
  const bounds =
    indexKind === "label"
      ? undefined
      : extents?.map((ends) => {
          const [from, to] = ends ? ends.map(readAt) : [];
          return typeof from === "number" && typeof to === "number"
            ? ([Math.min(from, to), Math.max(from, to)] as const)
            : null;
        });
  const heights =
    !upright && typeof rowHeight === "function" ? data.map((_, row) => rowHeight(row)) : undefined;
  const place = (range: ChartRange) =>
    placeRows(raw as IndexScaleRow<IndexScaleKind>[], {
      kind: indexKind,
      mode,
      range,
      timeZone,
      extents: bounds,
      sizes: heights,
      // A plot that scrolls shows a part at a time, which needs names of its own.
      ticks: Math.max(tickCounts[size] + 2, rowWidth ? data.length / 4 : 0),
    });
  const whole = place(null);
  const known = whole.values.flatMap((at, row) => (at === null ? [] : [{ at, row }]));
  if (known.some(({ at }, i) => i > 0 && at < (known[i - 1] as { at: number }).at)) {
    known.sort((a, b) => a.at - b.at);
  }
  const order = known.map(({ row }) => row);
  const numbers =
    indexKind === "number"
      ? valueFormat(resolved, indexFormat ?? { maximumFractionDigits: 6 })
      : null;
  const written = (at: number) =>
    numbers ? numbers.format(at) : formatTime(at, whole.rowUnit ?? "day", resolved, timeZone);
  /** What the axis calls the rows. */
  const labels = data.map((row, i) => {
    const at = whole.values[i] ?? null;
    if (indexKind === "label" || at === null) return labelOf(row, index);
    const ends = bounds?.[i];
    return ends
      ? fillTemplate(text.between, { from: written(ends[0]), to: written(ends[1]) })
      : written(at);
  });
  const rows = rowText ? data.map((_, row) => rowText(row)) : labels;
  const ids = raw.map((field, i) => {
    if (idKey) return labelOf(data[i] as object, idKey);
    return field instanceof Date && !Number.isNaN(field.getTime())
      ? field.toISOString()
      : String(field ?? "");
  });

  const rowsIn = (range: ChartRange) =>
    range
      ? known.filter(({ at, row }) => {
          const ends = bounds?.[row];
          return ends ? ends[1] > range[0] && ends[0] < range[1] : at >= range[0] && at <= range[1];
        })
      : known;
  const nameOf = (row: number, end: 0 | 1) => {
    const ends = rowText ? null : bounds?.[row];
    return ends ? written(ends[end]) : (rows[row] ?? "");
  };
  const range = useChartRange({
    full: indexKind === "label" ? [0, Math.max(0, data.length - 1)] : whole.domain,
    range: givenRange ?? (givenRange === undefined ? (panel?.range ?? groupValue?.range) : null),
    defaultRange,
    onRangeChange: (next) => {
      onRangeChange?.(next);
      panel?.onRangeChange?.(next);
      groupValue?.onRangeChange?.(next);
    },
    minSpan: indexKind === "label" ? 2 : spanOfRows(known.map(({ at }) => at)),
    textOf: (next) => {
      const shown = rowsIn(next);
      const [from, to] = [shown[0], shown[shown.length - 1]];
      return from && to
        ? fillTemplate(text.range, {
            from: nameOf(from.row, 0),
            to: nameOf(to.row, 1),
            count: shown.length,
            total: known.length,
          })
        : "";
    },
  });
  const scale = range.range ? place(range.range) : whole;
  const visible = range.range ? rowsIn(range.range).map(({ row }) => row) : order;

  // The series, and from where to where each value goes.
  const times = valueKind === "time";
  const values =
    givenValues ??
    given.map(({ key }) =>
      data.map((row) =>
        times
          ? readTime((row as Record<string, TimeValue | undefined>)[key], timeZone)
          : readValue(row, key),
      ),
    );
  // One that is switched off or gone can't stand out, and must not leave the others faded.
  const emphasis =
    [pointedKey, litKey, givenEmphasis].find(
      (key) => key !== null && !hidden.includes(key) && given.some((item) => item.key === key),
    ) ?? null;
  const series = given.map(
    (item, i): ChartSeriesView => ({
      ...seriesStyle(i, item.color),
      key: item.key,
      label: item.label,
      index: i,
      hidden: hidden.includes(item.key),
      dimmed: emphasis !== null && emphasis !== item.key,
      muted: item.muted === true,
      axis: item.axis ?? "start",
      swatch: item.swatch ?? swatch,
    }),
  );
  const shown = series.filter((item) => !item.hidden);
  const places = shown.map((item) => item.index);
  const allHidden = series.length > 0 && shown.length === 0;
  const placed = spansOf?.(places);
  const spans = new Map(placed?.map((list, i) => [shown[i]?.index, list]));

  // The value axes.
  const readLevel = (at: string | number) => {
    if (times) return readTime(at, timeZone);
    const number = at === "" ? Number.NaN : Number(at);
    return Number.isFinite(number) ? number : null;
  };
  const placedReach = [
    ...reach,
    ...annotationReach(annotations, readLevel),
    ...[...added.values()].flatMap((part) => part.reach ?? []),
  ];
  const reachOf = (side: ChartAxisSide) => {
    const all: number[] = side === "start" ? [...placedReach] : [];
    for (const item of shown) {
      if (item.axis !== side) continue;
      const list = spans.get(item.index);
      const line = values[item.index];
      for (const row of visible) {
        const span = list?.[row];
        if (span) all.push(span.from, span.to);
        else if (!placed) {
          const own = line?.[row] ?? null;
          if (own !== null) all.push(own);
        }
      }
    }
    return all;
  };
  const count = valueAxis.ticks ?? tickCounts[size];
  const scaling: ValueScaleOptions = {
    kind: valueKind,
    baseline,
    min,
    max,
    ticks: count,
    timeZone,
  };
  const ownReach = reachOf("start");
  const ownDomain = scaleOf(ownReach, scaling).domain;
  let start = groupValue?.least?.reach
    ? scaleOf([...ownReach, ...groupValue.least.reach], scaling)
    : scaleOf(ownReach, scaling);
  let end: ReturnType<typeof scaleOf> | null = null;
  if (secondAxis || series.some((item) => item.axis === "end")) {
    const second = reachOf("end");
    const free =
      secondAxis?.align === "free" ||
      valueKind !== "linear" ||
      [min, max, secondAxis?.min, secondAxis?.max].some((limit) => limit !== undefined);
    if (free) {
      end = scaleOf(second, { ...scaling, min: secondAxis?.min, max: secondAxis?.max });
    } else [start, end] = alignedScales(ownReach, second, count);
  }
  // Without anything to read on it the first axis goes, and the gridlines are those of the second.
  const isAlone =
    upright &&
    end !== null &&
    !allHidden &&
    placedReach.length === 0 &&
    shown.every((item) => item.axis === "end");
  if (isAlone && end) start = end;

  const y = (at: number, axis: ChartAxisSide = "start") => {
    const from = ((axis === "end" && end) || start).at(at);
    return upright !== (valueAxis.reverse === true) ? 100 - from : from;
  };
  const x = (row: number) => scale.at(scale.values[row]);
  const ticksOf = (axis: ChartAxisSide): ChartTick[] => {
    const from = axis === "end" ? end : start;
    if (!from) return [];
    if (from.unit) {
      const words = timeTickTexts(from.ticks, from.unit, resolved, timeZone);
      return from.ticks.map((tick, i) => {
        const { text: short = "", major } = words[i] ?? {};
        const at = { value: tick, place: y(tick, axis) };
        // Beside a plot there is one line for each tick, and below it a second one for the days or years.
        return upright
          ? { ...at, text: major ? `${short} ${major}` : short }
          : { ...at, text: short, major };
      });
    }
    const firstEnd = given.find((item) => item.axis === "end");
    const texts =
      axis === "end"
        ? axisTexts(
            from.ticks,
            valueKind,
            resolved,
            secondAxis?.format ?? firstEnd?.format ?? format,
          )
        : axisTexts(from.ticks, valueKind, resolved, format, axisFormat);
    return from.ticks.map((tick, i) => ({
      value: tick,
      place: y(tick, axis),
      text: texts[i] ?? "",
    }));
  };
  const ticks = ticksOf("start");
  const endTicks = ticksOf("end");

  let indexTicks: ChartIndexTick[];
  if (indexKind === "label") {
    // In a horizontal chart each row has its name. Below a plot no more than can be measured.
    const every = upright ? Math.ceil(visible.length / MOST_LABELS) : 1;
    indexTicks = labelledIndices(visible.length, every).map((i) => {
      const row = visible[i] as number;
      return { place: x(row), text: labels[row] ?? "", row };
    });
    if (ownTicks) {
      const wanted = new Set(ownTicks.map(String));
      const chosen = visible.filter((row) => wanted.has(labels[row] as string));
      const stride = upright ? Math.ceil(chosen.length / MOST_LABELS) : 1;
      indexTicks = labelledIndices(chosen.length, stride).map((i) => {
        const row = chosen[i] as number;
        return { place: x(row), text: labels[row] ?? "", row };
      });
    }
  } else {
    let marked = scale.ticks;
    if (ownTicks) {
      const inSight = ownTicks
        .flatMap((tick) => readAt(tick) ?? [])
        .filter((tick) => scale.at(tick) >= -1e-6 && scale.at(tick) <= 100 + 1e-6)
        .sort((a, b) => a - b);
      const stride = Math.ceil(inSight.length / MOST_LABELS);
      marked = labelledIndices(inSight.length, stride).map((i) => inSight[i] as number);
    }
    const unit = scale.unit !== null && ownTicks ? timeUnit(marked, timeZone) : scale.unit;
    const texts =
      unit === null
        ? axisTexts(marked, "linear", resolved, indexFormat).map((words) => ({ text: words }))
        : timeTickTexts(marked, unit, resolved, timeZone);
    indexTicks = marked.map((tick, i) => ({
      place: scale.at(tick),
      ...(texts[i] ?? { text: "" }),
      row: null,
    }));
  }

  // Words.
  const formatOf = (axis: ChartAxisSide | undefined) =>
    axis === "end" ? (secondAxis?.format ?? format) : format;
  // Each with the digits that its own values need: 0.0001 to 0.0003 would all read 0.
  const formats = given.map((item, s) =>
    exactFormat(values[s] ?? [], resolved, item.format ?? formatOf(item.axis)),
  );
  const [plain, plainEnd] = (["start", "end"] as const).map((side) =>
    exactFormat(
      given.flatMap((item, s) => ((item.axis ?? "start") === side ? (values[s] ?? []) : [])),
      resolved,
      formatOf(side),
    ),
  ) as [Intl.NumberFormat, Intl.NumberFormat];
  const timeText = (at: number) => formatTime(at, start.rowUnit ?? "day", resolved, timeZone);
  const formatValue = (number: number, s?: number) =>
    times ? timeText(number) : ((s === undefined ? undefined : formats[s]) ?? plain).format(number);
  const formatLevel = (level: number, axis: ChartAxisSide = "start") => {
    if (times) return timeText(level);
    if (levelFormat) return exactFormat([level], resolved, levelFormat).format(level);
    return (axis === "end" ? plainEnd : plain).format(level);
  };
  const cellText = (s: number, row: number) => {
    const own = values[s]?.[row] ?? null;
    return own === null ? noValueLabel : formatValue(own, s);
  };
  const totalOf = (row: number, of: readonly ChartSeriesView[]) => {
    let sum: number | null = null;
    for (const item of of) {
      const own = item.muted ? null : (values[item.index]?.[row] ?? null);
      if (own !== null) sum = (sum ?? 0) + own;
    }
    return sum;
  };
  /** Gives lines of the chart's own the look of their series, and leaves out those of a hidden one. */
  const resolve = (list: readonly ChartGivenDetail[]): ChartDetail[] =>
    list.flatMap(({ series: of, ...detail }) => {
      if (of === undefined) return [detail];
      const item = series[typeof of === "number" ? of : of.index];
      return item?.hidden ? [] : [{ ...detail, series: item }];
    });
  const details = (row: number): ChartDetail[] => {
    if (ownDetails) return resolve(ownDetails(row, places));
    const list = shown
      .filter((item) => !item.muted)
      .map((item): ChartDetail => {
        const own = values[item.index]?.[row] ?? null;
        return {
          key: item.key,
          label: item.label,
          value: own,
          text: cellText(item.index, row),
          note: own === null ? undefined : noteAt?.(item.index, row, places),
          series: item,
        };
      });
    if (hasTotal && list.length > 1) {
      const sum = totalOf(row, shown);
      list.push({
        key: "total",
        label: text.total,
        value: sum,
        text: sum === null ? noValueLabel : formatValue(sum),
        total: true,
      });
    }
    return list;
  };

  const selected = picks && !marksOf && picked !== null ? ids.indexOf(picked) : -1;
  const pick = picks ? (next: string) => setPicked(next === picked ? null : next) : undefined;
  const select = pick
    ? (row: number) => {
        const next = ids[row];
        if (next !== undefined) pick(next);
      }
    : undefined;
  const descriptionId = `${id}-description`;
  const hasWords = props.description !== undefined || props.summary !== false;

  let annotated: PlacedAnnotation[] = [];
  const view: ChartFrameView = {
    slot,
    label: props.label,
    descriptionId: hasWords ? descriptionId : undefined,
    orientation,
    mode,
    size,
    animate,
    rows,
    ids,
    order,
    visible,
    series,
    values,
    spanAt: (s, row) => {
      const list = spans.get(s);
      if (list || placed) return list?.[row] ?? null;
      const own = values[s]?.[row] ?? null;
      return own === null ? null : { from: view.base(series[s]?.axis), to: own };
    },
    x,
    y,
    point: (row, at, axis) =>
      upright ? { x: x(row), y: y(at, axis) } : { x: y(at, axis), y: x(row) },
    placeOf: (at) => {
      if (indexKind === "label") {
        const row = labels.indexOf(String(at));
        return row < 0 ? null : x(row);
      }
      const moment = readAt(at);
      const found = moment === null ? Number.NaN : scale.at(moment);
      return Number.isNaN(found) ? null : found;
    },
    indexText: (at) => {
      const moment = indexKind === "label" ? null : readAt(at);
      return moment === null ? String(at) : written(moment);
    },
    extent: scale.extent,
    band: scale.band,
    base: (axis = "start") => {
      const [low, high] = ((axis === "end" && end) || start).domain;
      return Math.min(high, Math.max(low, 0));
    },
    indexScale: scale,
    valueScales: { start, end },
    // Without a series there is nothing that an axis could measure.
    ticks: allHidden && placedReach.length === 0 ? [] : ticks,
    endTicks: allHidden ? [] : endTicks,
    indexTicks,
    range,
    hidden,
    setHidden,
    setEmphasis,
    marks: null,
    picked: picks ? picked : null,
    pick,
    selected: selected < 0 ? null : selected,
    select,
    formatValue,
    formatLevel,
    readLevel,
    stacked,
    totalLabel: text.total,
    noValueLabel,
    locale: resolved,
    timeZone,
    details,
    detailRank: ownDetails ? "first" : valueAxis.reverse ? "smallest" : "largest",
    remarks: (row) => [
      ...annotationTexts(annotated, row),
      ...[...added.values()].flatMap((part) => part.textAt?.(row) ?? []),
    ],
    plotRef,
    addPlotHandlers,
    contribute,
  };
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  annotated = placeAnnotations(annotations, view, text.between);
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  view.marks =
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    marksOf?.(view).filter(
      (mark) =>
        !(mark.series !== undefined && series[mark.series]?.hidden) &&
        Number.isFinite(mark.x) &&
        Number.isFinite(mark.y),
    ) ?? null;

  // The room for the axes.
  const ownGutter = longestText(ticks.map((tick) => tick.text)) + 1;
  const outside = upright && !valueAxis.hidden && valueAxis.placement !== "inside";
  const firstSide = valueAxis.side ?? "start";
  const room = { start: 0, end: 0 };
  if (outside) {
    room[firstSide] = Math.max(isAlone ? 0 : ownGutter, groupValue?.least?.gutter ?? 0);
    if (end) {
      const other = firstSide === "start" ? "end" : "start";
      room[other] = longestText(endTicks.map((tick) => tick.text)) + 1;
    }
  } else if (!upright && indexAxis.labels !== "none") {
    room.start = longestText(indexTicks.map((tick) => tick.text)) + 2 + (indexAxis.icons ? 3 : 0);
  }
  const foot = upright
    ? footHeight({
        labels: indexAxis.labels,
        angle: indexAxis.angle,
        icons: indexAxis.icons !== undefined,
        majors: indexTicks.some((tick) => tick.major !== undefined),
        groups: indexAxis.group !== undefined,
        title: indexAxis.title !== undefined,
      })
    : footHeight({
        labels: valueAxis.hidden ? "none" : "auto",
        majors: ticks.some((tick) => tick.major !== undefined),
        title: valueAxis.title !== undefined,
      });

  const [low, high] = ownDomain;
  const report = groupValue?.report;
  useEffect(() => {
    report?.(id, { gutter: ownGutter, domain: [low, high] });
    return () => report?.(id, null);
  }, [report, id, ownGutter, low, high]);

  const empty =
    order.length === 0 ||
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    (!values.some((line) => line.some((own) => own !== null)) && !view.marks?.length);
  const beside = shown.filter((item) => !item.muted).length;
  const look: Look = {
    indexAxis,
    isAlone,
    groups: indexAxis.group
      ? data.map((row) => labelOf(row, indexAxis.group as string))
      : undefined,
    valueAxis,
    grid,
    guide,
    tooltip: tooltipOptions,
    annotations,
    text,
    rowWidth: upright ? rowWidth : undefined,
    rowsHeight: heights
      ? visible.reduce((sum, row) => sum + (heights[row] ?? 0), 0)
      : visible.length *
        (typeof rowHeight === "number"
          ? rowHeight
          : spansOf
            ? rowHeights[size]
            : Math.max(rowHeights[size], beside * 0.875 + 0.625)),
    namesStart: upright ? namesRoom(gutters?.start) : null,
    namesEnd: namesRoom(gutters?.end),
    activeDots: activeDots && !marksOf,
    allHidden,
    resolve,
    least: (legend ?? series.length > 1) ? leastHeights[size] : 0,
    gutter: room.start,
    gutterEnd: room.end,
    foot,
    pointer,
    cursor,
    startsAtEnd: indexKind === "time",
    place: placeRef,
    setLit,
    innerRef,
    scrollRef,
  };

  const legendElement =
    look.least > 0 ? (
      <ChartLegend
        series={given}
        swatch={swatch}
        mode={legend === "toggle" ? "toggle" : "static"}
        hidden={hidden}
        onHiddenChange={setHidden}
        onItemHover={setEmphasis}
        placement={legendPlacement}
        label={text.legend}
        showAllLabel={text.showAll}
        showFewerLabel={text.showFewer}
      />
    ) : null;
  const titles = [
    { axis: "start", title: upright && !isAlone ? valueAxis.title : undefined },
    { axis: "end", title: upright && end ? secondAxis?.title : undefined },
  ];
  if (firstSide === "end") titles.reverse();

  const sentences = [
    (typeof summaryText === "function" ? summaryText(places) : summaryText) ??
      summarizeSeries(
        order.map((row) => rows[row] as string),
        shown,
        shown.map((item) => order.map((row) => values[item.index]?.[row] ?? null)),
        {
          formatValue: (number, s) => formatValue(number, shown[s]?.index),
          text: ownText,
          reverse: valueAxis.reverse,
        },
      ),
    summaryNote,
    ...[...added.values()].map((part) => part.summary),
  ];

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes={cn(
        upright && (select ? withAction : chartHeights)[size],
        // Many names need several rows on a phone. The figure then grows, and the plot stays one.
        upright && legendElement && "min-h-min",
      )}
      empty={empty}
      summaryText={sentences.filter(Boolean).join(" ")}
      descriptionId={descriptionId}
      moreRows={text.moreRows}
      table={empty ? undefined : (ownTable ?? tableOf())}
      after={<AnnotationList slot={slot} placed={annotated} />}
    >
      {/* eslint-disable-next-line -- it wants what an earlier render or an event left there */}
      <ChartContext.Provider value={view}>
        <LookContext.Provider value={look}>
          <Cursor groupId={id} group={groupValue}>
            {legendPlacement === "top" ? legendElement : null}
            {titles.some(({ title }) => title || (end && title !== undefined)) ? (
              <div
                data-slot={`${slot}-axis-titles`}
                dir="ltr"
                className="-mb-1 flex shrink-0 justify-between gap-4 font-medium text-muted-foreground"
              >
                {titles.map(({ axis, title }) => (
                  <span
                    key={axis}
                    data-slot={`${slot}-axis-title`}
                    className="flex min-h-4 min-w-0 items-center gap-1.5"
                  >
                    {end && title !== undefined
                      ? shown.map((item) =>
                          item.axis === axis && !item.muted ? (
                            <ChartSwatch
                              key={item.key}
                              swatch={item.swatch}
                              index={item.index}
                              color={given[item.index]?.color}
                            />
                          ) : null,
                        )
                      : null}
                    {title ? (
                      <span
                        data-slot={`${slot}-axis-title-text`}
                        dir="auto"
                        className="min-w-0 truncate"
                      >
                        {title}
                      </span>
                    ) : null}
                  </span>
                ))}
              </div>
            ) : null}
            {legendPlacement === "end" ? (
              <div
                data-slot={`${slot}-body`}
                className={cn(
                  "flex flex-auto flex-col gap-3 @sm:flex-row",
                  // Beside the plot a long list scrolls, and asks for no height of its own.
                  upright && "@sm:min-h-0 @sm:basis-0",
                )}
              >
                <Stage>{children}</Stage>
                {legendElement}
              </div>
            ) : (
              <Stage>{children}</Stage>
            )}
            {legendPlacement === "bottom" ? legendElement : null}
            {select ? <SelectAction /> : null}
            <p data-slot={`${slot}-range-status`} role="status" className="sr-only">
              {range.announcement}
            </p>
          </Cursor>
        </LookContext.Provider>
      </ChartContext.Provider>
    </ChartFigure>
  );

  /** Every value in a row of its own, or what is worth knowing of each series where nobody would read them all. */
  function tableOf(): ChartTableView {
    if (data.length > FULL_TABLE) {
      return {
        head: [text.series, text.values, text.lowest, text.median, text.highest],
        rows: series.map((item) => {
          const own = values[item.index] ?? [];
          const write = (percent: number) => {
            const found = percentile(own, percent);
            return found === null ? noValueLabel : formatValue(found, item.index);
          };
          return {
            header: item.label,
            cells: [
              valueFormat(resolved).format(own.filter((number) => number !== null).length),
              write(0),
              write(50),
              write(100),
            ],
          };
        }),
      };
    }
    // All series, whatever the legend shows: a table that changed with it would not add up.
    const all = series.map((item) => item.index);
    const sums = hasTotal && series.filter((item) => !item.muted).length > 1;
    return {
      head: [
        indexLabel ?? index,
        ...series.map((item) => item.label),
        ...(sums ? [text.total] : []),
      ],
      rows: rows.map((header, row) => {
        const sum = sums ? totalOf(row, series) : null;
        return {
          header,
          cells: [
            ...series.map((item) => {
              const note =
                values[item.index]?.[row] == null ? undefined : noteAt?.(item.index, row, all);
              return `${cellText(item.index, row)}${note ? ` (${note})` : ""}`;
            }),
            ...(sums ? [sum === null ? noValueLabel : formatValue(sum)] : []),
          ],
        };
      }),
    };
  }
});

const subscribeNothing = () => () => {};
const nothing = () => null;

/** The room for names, as a CSS length. In a narrow chart no more than its share. */
function namesRoom(names: readonly string[] | number | undefined): string | null {
  const characters = typeof names === "number" ? names : names?.length ? longestText(names) : 0;
  return characters > 0 ? `min(${characters}ch + 1.25rem, 12rem, 30cqi)` : null;
}

/** The mark whose box is nearest to a pointer, no further away than 24px. Of several under it the one drawn last. */
function nearestMark(pointer: ChartPointer, marks: readonly ChartFrameMark[]): number | null {
  let nearest: number | null = null;
  let least = 24 ** 2;
  marks.forEach((mark, i) => {
    const across = Math.abs((mark.x / 100) * pointer.width - pointer.x);
    const down = Math.abs((mark.y / 100) * pointer.height - pointer.y);
    const dx = Math.max(0, across - ((mark.width ?? 0) / 200) * pointer.width);
    const dy = Math.max(0, down - ((mark.height ?? 0) / 200) * pointer.height);
    const distance = dx * dx + dy * dy;
    if (distance <= least) {
      nearest = i;
      least = distance;
    }
  });
  return nearest;
}

/** The mark that an arrow key goes to: the nearest of the next row that has one, or the next one within the row. */
function nextMark(
  { marks, order, orientation }: ChartFrameView,
  from: number,
  by: number,
  within: boolean,
): number {
  const all = marks ?? [];
  const here = all[from];
  if (!here) return from;
  const across = (mark: ChartFrameMark) => (orientation === "vertical" ? mark.y : mark.x);
  const rank = new Map(order.map((row, i) => [row, i]));
  const rankOf = (mark: ChartFrameMark) => rank.get(mark.row) ?? 0;
  let best = from;
  let least = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY] as const;
  all.forEach((mark, i) => {
    const rows = (rankOf(mark) - rankOf(here)) * by;
    // Two at the very same place follow each other as they stand in the list.
    const aside = (across(mark) - across(here)) * by || (i - from) * by * 1e-9;
    if (within ? rows !== 0 || aside <= 0 : rows <= 0) return;
    const distance = Math.abs(across(mark) - across(here));
    if (rows < least[0] || (rows === least[0] && distance < least[1])) {
      best = i;
      least = [rows, distance];
    }
  });
  return best;
}

/** Where the reader is. It holds the cursor's state, so that a moving pointer renders neither the frame nor the marks. */
function Cursor({
  groupId,
  group,
  children,
}: {
  groupId: string;
  group: React.ContextType<typeof ChartGroupContext>;
  children: ReactNode;
}) {
  const frame = useChartFrame("ChartPlot");
  const look = useLook();
  const { visible, plotRef, rows, ids, series, marks } = frame;
  const { cursor: own, innerRef, scrollRef } = look;
  const [, setScrolled] = useState(0);
  /** The series of the mark under the pointer, and the key of the one that the keyboard went to. */
  const [met, setMet] = useState<number | null>(null);
  const [walked, setWalked] = useState<string | null>(null);
  const level = frame.orientation === "horizontal";

  const others = useSyncExternalStore(
    group?.store.subscribe ?? subscribeNothing,
    group?.store.get ?? nothing,
    nothing,
  );
  const placeIn = (row: number) => {
    const at = frame.indexScale.values[row];
    return look.startsAtEnd && typeof at === "number" ? at : (ids[row] as string);
  };
  /** What the slider walks: the rows in sight, or the chart's marks. */
  const stops = marks?.map((mark) => mark.row) ?? visible;
  const followedRow =
    others && others.chart !== groupId ? stops.findIndex((row) => placeIn(row) === others.at) : -1;
  const placesShown = series.flatMap((item) => (item.hidden ? [] : [item.index]));

  /** The row or the mark that a pointer means, as the cursor's own ways count them. */
  const metBy = (pointer: ChartPointer): { at: number | null; series?: number | undefined } => {
    const outer = plotRef.current?.getBoundingClientRect();
    const box = innerRef.current?.getBoundingClientRect();
    const inner: ChartPointer =
      outer && box && box.width > 0
        ? {
            ...pointer,
            x: pointer.x + outer.left - box.left,
            y: pointer.y + outer.top - box.top,
            width: box.width,
            height: box.height,
          }
        : pointer;
    if (inner.y > inner.height) return { at: null };
    if (own.locate) return { at: own.locate(inner) };
    if (marks) return { at: nearestMark(inner, marks) };
    if (look.pointer === "mark") {
      const ends = series.flatMap(({ hidden, muted, index, axis }) =>
        hidden || muted
          ? []
          : visible.flatMap((row) => {
              const span = frame.spanAt(index, row);
              return span ? [{ row, index, point: frame.point(row, span.to, axis) }] : [];
            }),
      );
      const near = nearestPoint(
        inner,
        ends.map(({ point }) => point),
      );
      const end = near === null ? undefined : ends[near];
      return { at: end?.row ?? null, series: end?.index };
    }
    const along = level ? inner.y / inner.height : inner.x / inner.width;
    return { at: frame.indexScale.nearest(along * 100) };
  };
  // The cursor counts what is in sight, and the chart its rows. Marks have one place for both.
  const toIndex = (at: number | null | undefined) =>
    at === null || at === undefined ? null : marks ? at : visible.indexOf(at);
  const fromIndex = (i: number) => (marks ? i : (visible[i] as number));

  const walkedSeries = own.series
    ? (series.find(({ key, hidden }) => key === walked && !hidden) ?? null)
    : null;
  /** The next series of a row, by where they lie on the screen. After the last come all of them again. */
  const walk = (row: number, by: number) => {
    const list = series
      .flatMap(({ key, hidden, muted, index, axis }) => {
        const span = hidden || muted ? null : frame.spanAt(index, row);
        return span ? [{ key, at: frame.y(span.to, axis) }] : [];
      })
      .sort((a, b) => a.at - b.at);
    const now = list.findIndex(({ key }) => key === walkedSeries?.key);
    const next = now < 0 ? (by > 0 ? 0 : list.length - 1) : now + by;
    setWalked(list[next]?.key ?? null);
  };
  const stepTo = (from: number, key: ChartCursorKey): number | null => {
    const asked = toIndex(own.step?.(fromIndex(from), key));
    if (asked !== null && asked >= 0) return asked;
    // As the eye goes: down is down, whichever way the rows run.
    const [back, on, before, after] = level
      ? (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] as const)
      : (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] as const);
    const along = key === on ? 1 : key === back ? -1 : 0;
    const aside = key === after ? 1 : key === before ? -1 : 0;
    if (marks && (along || aside)) return nextMark(frame, from, along || aside, aside !== 0);
    if (own.series && aside) {
      walk(fromIndex(from), aside);
      return from;
    }
    return level && along ? Math.min(stops.length - 1, Math.max(0, from + along)) : null;
  };

  const titleAt = (i: number) => marks?.[i]?.title ?? rows[stops[i] as number] ?? "";
  const detailsAt = (i: number): readonly ChartDetail[] => {
    const mark = marks?.[i];
    if (mark?.details) return look.resolve(mark.details);
    const all = frame.details(stops[i] as number);
    return mark?.series === undefined
      ? all
      : all.filter((detail) => detail.series?.index === mark.series);
  };
  const idAt = (i: number) => (marks ? marks[i]?.id : ids[visible[i] as number]) ?? "";
  const textAt = (i: number) => {
    const row = stops[i] as number;
    if (own.textAt) return own.textAt(fromIndex(i), placesShown, walkedSeries?.index ?? null);
    const details = detailsAt(i).filter(
      ({ series: of }) => !walkedSeries || of?.key === walkedSeries.key,
    );
    const parts = [
      ...(look.allHidden && details.length === 0 ? [look.text.allHidden] : []),
      ...details.map(({ label, text, note }) => `${label} ${text}${note ? ` ${note}` : ""}`),
      ...frame.remarks(row),
      ...(frame.picked === idAt(i) ? [look.text.selected] : []),
    ];
    return `${titleAt(i)}${parts.length > 0 ? `: ${parts.join(", ")}` : ""}`;
  };
  const first = toIndex(
    own.start ??
      (marks && frame.picked !== null
        ? marks.findIndex(({ id }) => id === frame.picked)
        : frame.selected),
  );
  const { onPick } = own;
  const { pick } = frame;
  const cursor = useChartCursor({
    items: stops.map((_, i) => idAt(i)),
    plotRef,
    locate: (pointer) => {
      const found = metBy(pointer);
      setMet(found.series ?? null);
      return toIndex(found.at);
    },
    textAt,
    start: first,
    step: own.step || own.series || marks || level ? stepTo : undefined,
    onPick: onPick
      ? (i) => onPick(fromIndex(i), marks ? (marks[i]?.series ?? null) : seriesNow())
      : pick
        ? (i) => pick(idAt(i))
        : undefined,
    pinnable: look.tooltip?.pinnable,
    holds: own.holds,
    followed: followedRow < 0 ? null : followedRow,
    onActiveChange: group
      ? (i) => group.store.set(groupId, i === null ? null : placeIn(stops[i] as number))
      : undefined,
    place: look.place,
  });

  const now = cursor.active;
  const row = now === null ? null : (stops[now] ?? null);
  const mark = (now === null ? undefined : marks?.[now]) ?? null;
  function seriesNow(): number | null {
    const under = met !== null && !series[met]?.hidden ? met : null;
    return cursor.byPointer ? under : (walkedSeries?.index ?? null);
  }
  const activeSeries = row === null ? null : mark ? (mark.series ?? null) : seriesNow();
  const current =
    stops[cursor.index ?? (first !== null && first >= 0 ? first : stops.length - 1)] ?? 0;

  // The others fade while the keyboard is on one of them.
  const lit = own.series && cursor.inUse && !cursor.byPointer ? (walkedSeries?.key ?? null) : null;
  const { setEmphasis } = frame;
  const { setLit } = look;
  useEffect(() => {
    setLit(lit);
    // A mouse may still rest on a name in the legend. What came last counts.
    if (lit !== null) setEmphasis(null);
  }, [lit, setLit, setEmphasis]);

  const inView = (place: number) => {
    const box = scrollRef.current;
    if (!look.rowWidth || !box || !(box.clientWidth > 0)) return place;
    const at = ((place / 100) * box.scrollWidth - box.scrollLeft) / box.clientWidth;
    return Math.min(100, Math.max(0, at * 100));
  };
  const active: ChartActiveView = {
    row,
    series: activeSeries,
    mark,
    title: now === null || row === null ? "" : titleAt(now),
    details: now === null || row === null ? [] : detailsAt(now),
    current,
    own: cursor.inUse,
    pinned: cursor.pinned,
    show: (next) => {
      const at = stops.indexOf(next);
      if (at >= 0) cursor.show(at);
    },
    hide: cursor.hide,
    cursor,
    inView,
  };

  // The tooltip goes along when the plot scrolls under it.
  const scrolls = look.rowWidth !== undefined;
  const showing = row !== null;
  useEffect(() => {
    const box = scrollRef.current;
    if (!scrolls || !showing || !box) return;
    const onScroll = () => setScrolled((times) => times + 1);
    box.addEventListener("scroll", onScroll, { passive: true });
    return () => box.removeEventListener("scroll", onScroll);
  }, [scrolls, showing, scrollRef]);

  // The keyboard's row comes into view. A pointer is on one that is.
  const at = row === null ? null : mark ? mark.x : frame.x(row);
  useBrowserLayoutEffect(() => {
    const box = scrollRef.current;
    if (!scrolls || at === null || !box) return;
    const place = (at / 100) * box.scrollWidth - box.scrollLeft;
    const room = box.clientWidth * 0.1;
    if (place < 1) box.scrollLeft += place - room;
    else if (place > box.clientWidth - 1) box.scrollLeft += place - box.clientWidth + room;
  }, [scrolls, at, scrollRef]);

  usePanelHandle(
    {
      label: frame.label,
      rows,
      series,
      values: frame.values,
      visible,
      show: active.show,
      hide: active.hide,
    },
    () => plotRef.current?.closest("figure"),
  );

  return <ChartActiveContext.Provider value={active}>{children}</ChartActiveContext.Provider>;
}

/** The plot with its axes, and below it what is added to the chart. */
function Stage({ children }: { children: ReactNode }) {
  const { slot, orientation } = useChartFrame("ChartFrame");
  const { gutter, gutterEnd, rowsHeight, foot, least, namesStart, namesEnd } = useLook();
  const level = orientation === "horizontal";
  // Both sides in a narrow chart would leave the plot no room.
  const start = namesStart && (namesEnd ? `var(--chart-both) * ${namesStart}` : namesStart);
  return (
    <div
      data-slot={`${slot}-stage`}
      // The base of a flexible height, so that one in the caller's className still wins.
      className="@container flex min-h-0 min-w-0 flex-auto flex-col"
      style={
        level
          ? { flexBasis: `${rowsHeight + foot + 0.5}rem` }
          : { flexBasis: 0, ...(least ? { minHeight: `${least + foot}rem` } : {}) }
      }
    >
      <div
        data-slot={`${slot}-stage-grid`}
        className="mr-[calc(var(--chart-gutter-end)+var(--chart-names-end))] ml-[calc(var(--chart-gutter)+var(--chart-names-start))] grid min-h-0 [--chart-both:0] @md:[--chart-both:1] flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] [grid-template-areas:'above'_'plot']"
        style={
          {
            "--chart-gutter": level
              ? gutter
                ? `min(${gutter}ch, 12rem, 40cqi)`
                : "0px"
              : gutterOf(gutter),
            "--chart-gutter-end": gutterOf(gutterEnd),
            "--chart-names-start": start ? `calc(${start})` : "0px",
            "--chart-names-end": namesEnd ?? "0px",
            "--chart-foot": `${foot}rem`,
          } as CSSProperties
        }
        suppressHydrationWarning
      >
        {/* Holds the row above the plot, which the first add-on would take. */}
        <div data-slot={`${slot}-above`} className="[grid-area:above]" />
        {children}
      </div>
    </div>
  );
}

const gutterOf = (characters: number) => (characters ? `calc(${characters}ch + 0.5rem)` : "0px");

/**
 * The plot of a ChartFrame: gridlines, axes, targets, the cursor and the tooltip, around the marks that are its children.
 * Marks ask `useChartFrame` for places in percent, and are drawn in the order in which they stand.
 */
export function ChartPlot({ children }: { children?: ReactNode }) {
  const { slot, range } = useChartFrame("ChartPlot");
  const { grid, annotations, text } = useLook();
  // Made here and handed on whole: a moving pointer renders the shell around it, and none of the marks.
  return (
    <PlotShell>
      <ChartGrid {...grid} />
      <ChartAnnotations items={annotations} layer="back" betweenLabel={text.between} />
      <div
        data-slot={`${slot}-marks`}
        className={cn(
          "pointer-events-none absolute inset-0",
          // Lines go on beyond the part that shows. Dots and strokes at its upper and lower edge stay whole.
          range.range && "[clip-path:inset(-1rem_0)]",
        )}
      >
        {children}
      </div>
      <ChartAnnotations items={annotations} layer="front" betweenLabel={text.between} />
    </PlotShell>
  );
}

function PlotShell({ children }: { children: ReactNode }) {
  const frame = useChartFrame("ChartPlot");
  const look = useLook();
  const { cursor, own, mark } = useChartActive("ChartPlot");
  const group = useContext(ChartGroupContext);
  const { slot, visible, orientation, plotRef } = frame;
  const { gutter, gutterEnd, rowWidth, scrollRef, innerRef, valueAxis, startsAtEnd, isAlone } =
    look;
  const { namesEnd, allHidden } = look;
  const upright = orientation === "vertical";
  const count = visible.length;

  // The latest rows of a time axis are what one came for, and else the first.
  useBrowserLayoutEffect(() => {
    const box = scrollRef.current;
    if (rowWidth && box) box.scrollLeft = startsAtEnd ? box.scrollWidth : 0;
  }, [rowWidth, startsAtEnd, scrollRef]);

  const { groups, indexAxis } = look;
  // eslint-disable-next-line -- it is only kept out of the rest
  const { group: _, ...indexProps } = indexAxis;
  // eslint-disable-next-line -- it is only kept out of the rest
  const { ticks: _ticks, reverse: _reverse, ...valueProps } = valueAxis;
  const names = <ChartIndexAxis {...indexProps} groups={groups} />;
  const numbers = <ChartValueAxis {...valueProps} />;
  const axes = (
    <>
      {isAlone ? null : numbers}
      {frame.valueScales.end ? (
        <ChartValueAxis
          scale="end"
          side={valueAxis.side === "end" ? "start" : "end"}
          placement={valueAxis.placement}
          hidden={valueAxis.hidden}
        />
      ) : null}
    </>
  );
  const inside = valueAxis.placement === "inside";
  const tooltip =
    look.tooltip && !allHidden && (own || group?.tooltip === "each") ? look.tooltip : null;

  return (
    <div
      ref={plotRef as RefObject<HTMLDivElement>}
      data-slot={`${slot}-view`}
      // A finger that slides sideways moves the cursor, and not a drawer around the chart.
      data-base-ui-swipe-ignore="x"
      className={cn(
        "@container relative mt-2 min-h-0 [grid-area:plot]",
        rowWidth ? "touch-auto" : "touch-pan-y touch-pinch-zoom",
      )}
      style={
        {
          // The share of the stage in the units of the plot, which is that much narrower.
          "--chart-gutter": upright
            ? gutterOf(gutter)
            : `min(${gutter}ch, 12rem, 0.6667 * (100cqi + ${namesEnd?.replace("30cqi", "100cqi") ?? "0px"}))`,
          "--chart-gutter-end": gutterOf(gutterEnd),
        } as CSSProperties
      }
      suppressHydrationWarning
      {...cursor.plot}
    >
      {upright ? (inside ? null : axes) : names}
      <div
        ref={scrollRef as RefObject<HTMLDivElement>}
        data-slot={`${slot}-scroll`}
        className={cn(
          "absolute inset-0 grid",
          // Room above for the dots and texts at the upper edge, which a scroll box cuts. It scrolls from the left on every page, as the plot runs: in one that scrolls from the right, Safari doesn't keep the box's own sticky children in view.
          rowWidth &&
            "-top-2 overflow-x-auto overflow-y-hidden pt-2 [direction:ltr] [scrollbar-width:thin]",
        )}
      >
        {/* As large as the plot, so that focus scrolls all of it into view, with the axis below. Unseen: the ring after it stands for it. In here, because a box that scrolls needs something in it that takes the focus. The position is written out because styles/build.css leaves Tailwind's word for it out. */}
        <input
          data-slot={`${slot}-cursor`}
          className="peer pointer-events-none [position:sticky] inset-x-0 z-1 m-0 h-[calc(100%-var(--chart-foot))] w-[100cqi] scroll-mt-1 scroll-mb-8 self-start opacity-0 outline-none [grid-area:1/1]"
          aria-label={frame.label}
          aria-describedby={frame.descriptionId}
          suppressHydrationWarning
          {...cursor.input}
        />
        <span
          data-slot={`${slot}-ring`}
          aria-hidden="true"
          className={cn(
            "pointer-events-none [position:sticky] inset-x-0 z-1 h-[calc(100%-var(--chart-foot))] w-[100cqi] self-start rounded-md [grid-area:1/1]",
            // A scroll box would cut one that lies outside.
            rowWidth
              ? "peer-focus-visible:outline-(length:--glowyx-ring-width,3px) peer-focus-visible:outline-ring peer-focus-visible:-outline-offset-[3px]"
              : "peer-focus-visible:outline-hidden peer-focus-visible:ring-(length:--glowyx-ring-width,3px) peer-focus-visible:ring-ring",
          )}
        />
        <div
          data-slot={`${slot}-inner`}
          className={cn(
            "@container relative h-full min-w-0 [grid-area:1/1]",
            // The texts go by the page again.
            rowWidth && "rtl:[direction:rtl]",
          )}
          style={rowWidth ? { width: `max(100%, ${count} * ${rowWidth})` } : undefined}
        >
          <div
            ref={innerRef as RefObject<HTMLDivElement>}
            data-slot={`${slot}-plot`}
            className="absolute inset-x-0 top-0 bottom-(--chart-foot)"
            style={{ "--chart-width": "100cqi" } as CSSProperties}
          >
            <Selected />
            {children}
            {/* A mark is its own guide: a band would point at all of its row. */}
            {mark ? null : <ChartGuide show={look.guide} />}
            {look.activeDots ? <ActiveDots /> : null}
          </div>
          {upright ? names : numbers}
        </div>
      </div>
      {/* In the plot the numbers lie on the marks, or an area would cover them. */}
      {upright && inside ? axes : null}
      {allHidden ? (
        <span
          data-slot={`${slot}-all-hidden`}
          // The slider says it.
          aria-hidden="true"
          className="wrap-anywhere pointer-events-none absolute inset-x-0 top-0 bottom-(--chart-foot) flex items-center justify-center text-center text-muted-foreground text-sm"
        >
          {look.text.allHidden}
        </span>
      ) : null}
      {tooltip ? (
        <div
          data-slot={`${slot}-tooltip-box`}
          className="pointer-events-none absolute inset-x-0 top-0 bottom-(--chart-foot)"
        >
          <ChartTooltip
            placement={tooltip.placement}
            sort={tooltip.sort}
            compare={tooltip.compare}
            max={tooltip.max}
            moreLabel={look.text.moreSeries}
          >
            {tooltip.content}
          </ChartTooltip>
        </div>
      ) : null}
    </div>
  );
}

/** The picked row, for as long as it is. */
function Selected() {
  const { slot, selected, orientation, mode, extent } = useChartFrame("ChartPlot");
  const { from, to } = selected === null ? { from: Number.NaN, to: Number.NaN } : extent(selected);
  if (!((from + to) / 2 >= -1e-6 && (from + to) / 2 <= 100 + 1e-6)) return null;
  const upright = orientation === "vertical";
  const bands = mode === "band";
  return (
    <span
      data-slot={`${slot}-selected`}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute border-foreground/60 [print-color-adjust:exact] forced-colors:border-[CanvasText]",
        upright ? "inset-y-0" : "inset-x-0",
        bands ? "bg-foreground/6" : "",
        bands && (upright ? "border-x-[1.5px]" : "border-y-[1.5px]"),
        !bands && (upright ? "-translate-x-1/2 border-s-[1.5px]" : "border-t-[1.5px]"),
      )}
      style={
        upright
          ? { left: `${round(from)}%`, width: `${round(to - from)}%` }
          : { top: `${round(from)}%`, height: `${round(to - from)}%` }
      }
    />
  );
}

/** A dot with a halo on each line at the row one is on, or on the one line that is meant. */
function ActiveDots() {
  const { slot, series, values, spanAt, point } = useChartFrame("ChartPlot");
  const { row, series: meant } = useChartActive("ChartPlot");
  if (row === null) return null;
  return (
    <>
      {series.map((item) => {
        const { hidden, muted, swatch, index, axis } = item;
        if (meant !== null && meant !== index) return null;
        if (hidden || muted || (swatch !== "line" && swatch !== "area" && swatch !== "dot")) {
          return null;
        }
        const span = (values[index]?.[row] ?? null) === null ? null : spanAt(index, row);
        const at = span && point(row, span.to, axis);
        if (!at || Number.isNaN(at.x) || Number.isNaN(at.y)) return null;
        return (
          <span
            key={item.key}
            data-slot={`${slot}-active-dot`}
            data-series={item.key}
            aria-hidden="true"
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) shadow-[0_0_0_8px_color-mix(in_oklch,var(--chart-color)_20%,transparent)] ring-2 ring-card [print-color-adjust:exact] forced-colors:bg-[CanvasText] print:hidden"
            style={{ ...colorOf(item.color), left: `${round(at.x)}%`, top: `${round(at.y)}%` }}
          />
        );
      })}
    </>
  );
}

/** A real button for the row one was on last: a slider has no press of its own on a touch screen. */
function SelectAction() {
  const { slot, rows, ids, marks, picked, pick } = useChartFrame("ChartFrame");
  const { row, mark } = useChartActive("ChartFrame");
  const { text } = useLook();
  // It outlives the tooltip, which the press on the button takes away.
  const [last, setLast] = useState<string | null>(null);
  const now = mark ? mark.id : row === null ? null : (ids[row] ?? null);
  if (now !== null && now !== last) setLast(now);
  const nameOf = (id: string | null) => {
    if (id === null) return undefined;
    const found = marks?.find((one) => one.id === id);
    return marks ? found && (found.title ?? rows[found.row]) : rows[ids.indexOf(id)];
  };
  // One that has gone with the data can't be picked any more.
  const at = [now, last, picked].find((id) => nameOf(id ?? null) !== undefined) ?? null;
  const name = nameOf(at);
  return (
    <MarkAction
      slot={`${slot}-action`}
      text={name ?? text.choose}
      actionLabel={
        name === undefined
          ? undefined
          : fillTemplate(at === picked ? text.deselect : text.select, { name })
      }
      onAction={at === null ? undefined : () => pick?.(at)}
    />
  );
}

/**
 * The base of every chart with axes, and the way to build your own: hand it rows and series, and draw the marks inside
 * ChartPlot. It brings the axes, the legend, the tooltip, the keyboard, the hidden table and the states.
 */
export const ChartFrame = Frame as unknown as <T extends object>(
  props: ChartFrameProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
