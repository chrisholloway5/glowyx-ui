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
  type ChartFrameView,
  ChartGroupContext,
  type ChartIndexTick,
  ChartPanelContext,
  type ChartSeriesView,
  type ChartSwatchKind,
  type ChartTick,
  useChartActive,
  useChartFrame,
  useOwnState,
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
import { formatTime, readTime, timeTickTexts } from "../../lib/chart-time.js";
import {
  colorOf,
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
import { ChartLegend } from "./chart-legend.js";
import { ChartTooltip, type ChartTooltipOptions } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";

// Physical sides: ml-(--chart-gutter) mr-(--chart-gutter-end). A plot runs from left to right on every page, with its value axis on the left.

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
  guide?: ChartGuideProps["show"];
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
  children?: ReactNode;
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
  /** Default "linear". */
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
  /** The axis of the series with `axis: "end"`. Both have their zero on one line unless `align` is "free". */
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
  /** More values that the axis has to reach, such as the ends of error bars. */
  reach?: readonly number[] | undefined;
  /** Adds the sum of a row to tooltip, slider and table. Default false. */
  total?: boolean | undefined;
  /**
   * What stands after a value in grey, in the tooltip, the slider and the table, such as its share. `shown` are the
   * places of the series that aren't hidden.
   */
  noteAt?:
    | ((series: number, row: number, shown: readonly number[]) => string | undefined)
    | undefined;
  /** The lines of the tooltip and the slider, in place of the series' values. */
  details?: ((row: number) => readonly ChartDetail[]) | undefined;
  /** The hidden table, in place of one with the series' values. */
  table?: ChartTableView | undefined;
  /** A sentence after the summary, or with `summaryText` in its place. */
  summaryNote?: string | undefined;
  summaryText?: string | undefined;
  /**
   * Which row a pointer means: the nearest along the index axis, or the row whose mark is nearest, within 24px.
   * Default "index".
   */
  pointer?: "index" | "mark" | undefined;
  /** The cursor's own ways, in row numbers. `locate` gets the pointer in pixels of the plot. */
  cursor?:
    | {
        locate?: ((pointer: ChartPointer) => number | null) | undefined;
        step?: ((from: number, key: ChartCursorKey) => number | null) | undefined;
        textAt?: ((row: number) => string) | undefined;
        start?: number | null | undefined;
        onPick?: ((row: number) => void) | undefined;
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
  grid: ChartGridProps;
  guide: ChartGuideProps["show"];
  tooltip: ChartTooltipOptions | null;
  annotations: readonly ChartAnnotation[];
  text: ChartFrameText;
  rowWidth: string | undefined;
  rowHeight: number;
  /** The width of the axes in characters, and the height of the one below in rem. */
  gutter: number;
  gutterEnd: number;
  foot: number;
  pointer: "index" | "mark";
  cursor: NonNullable<ErasedProps["cursor"]>;
  startsAtEnd: boolean;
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
const withAction = { sm: "h-51", md: "h-75", lg: "h-107" } as const;
/** The height of a row in rem, in a horizontal chart. */
const rowHeights = { sm: 1.5, md: 2.25, lg: 3 } as const;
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
    valueScale: valueKind = "linear",
    baseline = "zero",
    min,
    max,
    mode = "point",
    orientation = "vertical",
    secondAxis,
    swatch = "line",
    values: givenValues,
    spans: spansOf,
    reach = [],
    total = false,
    noteAt,
    details: ownDetails,
    table: ownTable,
    summaryNote,
    summaryText,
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
  const [emphasis, setEmphasis] = useState<string | null>(null);
  const [added, setAdded] = useState<ReadonlyMap<string, ChartContribution>>(() => new Map());
  const contribute = useRef((part: string, contribution: ChartContribution | null) => {
    setAdded((before) => {
      if (!contribution && !before.has(part)) return before;
      const next = new Map(before);
      if (contribution) next.set(part, contribution);
      else next.delete(part);
      return next;
    });
  }).current;

  const plotRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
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
  const place = (range: ChartRange) =>
    placeRows(raw as IndexScaleRow<IndexScaleKind>[], {
      kind: indexKind,
      mode,
      range,
      timeZone,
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
  const rows = data.map((row, i) => {
    const at = whole.values[i] ?? null;
    return indexKind === "label" || at === null ? labelOf(row, index) : written(at);
  });
  const ids = raw.map((field, i) => {
    if (idKey) return labelOf(data[i] as object, idKey);
    return field instanceof Date && !Number.isNaN(field.getTime())
      ? field.toISOString()
      : String(field ?? "");
  });

  const rowsIn = (range: ChartRange) =>
    range ? known.filter(({ at }) => at >= range[0] && at <= range[1]) : known;
  const nameAt = (at: number) =>
    indexKind === "label" ? (rows[Math.round(at)] ?? "") : written(at);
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
            from: nameAt(from.at),
            to: nameAt(to.at),
            count: shown.length,
            total: known.length,
          })
        : "";
    },
  });
  const scale = range.range ? place(range.range) : whole;
  const visible = range.range ? rowsIn(range.range).map(({ row }) => row) : order;

  // The series, and from where to where each value goes.
  const values = givenValues ?? given.map(({ key }) => data.map((row) => readValue(row, key)));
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
  const placed = spansOf?.(places);
  const spans = new Map(placed?.map((list, i) => [shown[i]?.index, list]));

  // The value axes.
  const placedReach = [
    ...reach,
    ...annotationReach(annotations),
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
  const scaling: ValueScaleOptions = { kind: valueKind, baseline, min, max, ticks: count };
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

  const y = (at: number, axis: ChartAxisSide = "start") => {
    const from = ((axis === "end" && end) || start).at(at);
    return upright !== (valueAxis.reverse === true) ? 100 - from : from;
  };
  const x = (row: number) => scale.at(scale.values[row]);
  const ticksOf = (axis: ChartAxisSide): ChartTick[] => {
    const from = axis === "end" ? end : start;
    if (!from) return [];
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
      return { place: x(row), text: rows[row] ?? "", row };
    });
  } else {
    const texts =
      scale.unit === null
        ? axisTexts(scale.ticks, "linear", resolved, indexFormat).map((words) => ({ text: words }))
        : timeTickTexts(scale.ticks, scale.unit, resolved, timeZone);
    indexTicks = scale.ticks.map((tick, i) => ({
      place: scale.at(tick),
      text: "",
      ...texts[i],
      row: null,
    }));
  }

  // Words.
  const formats = given.map((item) =>
    valueFormat(
      resolved,
      item.format ?? (item.axis === "end" ? (secondAxis?.format ?? format) : format),
    ),
  );
  const plain = valueFormat(resolved, format);
  const formatValue = (number: number, s?: number) =>
    ((s === undefined ? undefined : formats[s]) ?? plain).format(number);
  const cellText = (s: number, row: number) => {
    const own = values[s]?.[row] ?? null;
    return own === null ? noValueLabel : formatValue(own, s);
  };
  const totalOf = (row: number) => {
    let sum: number | null = null;
    for (const item of shown) {
      const own = item.muted ? null : (values[item.index]?.[row] ?? null);
      if (own !== null) sum = (sum ?? 0) + own;
    }
    return sum;
  };
  const details =
    ownDetails ??
    ((row: number): ChartDetail[] => {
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
        const sum = totalOf(row);
        list.push({
          key: "total",
          label: text.total,
          value: sum,
          text: sum === null ? noValueLabel : formatValue(sum),
          total: true,
        });
      }
      return list;
    });

  const selected = picks && picked !== null ? ids.indexOf(picked) : -1;
  const select = picks
    ? (row: number) => {
        const next = ids[row];
        if (next !== undefined) setPicked(next === picked ? null : next);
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
        const row = rows.indexOf(String(at));
        return row < 0 ? null : x(row);
      }
      const moment = indexKind === "time" ? readTime(at, timeZone) : Number(at);
      const found = moment === null ? Number.NaN : scale.at(moment);
      return Number.isNaN(found) ? null : found;
    },
    indexText: (at) => {
      const moment =
        indexKind === "label" ? null : indexKind === "time" ? readTime(at, timeZone) : Number(at);
      return moment === null ? String(at) : written(moment);
    },
    band: scale.band,
    base: (axis = "start") => {
      const [low, high] = ((axis === "end" && end) || start).domain;
      return Math.min(high, Math.max(low, 0));
    },
    indexScale: scale,
    valueScales: { start, end },
    ticks,
    endTicks,
    indexTicks,
    range,
    hidden,
    setHidden,
    setEmphasis,
    selected: selected < 0 ? null : selected,
    select,
    formatValue,
    noValueLabel,
    locale: resolved,
    timeZone,
    details,
    remarks: (row) => [
      ...annotationTexts(annotated, row),
      ...[...added.values()].flatMap((part) => part.textAt?.(row) ?? []),
    ],
    plotRef,
    addPlotHandlers,
    contribute,
  };
  annotated = placeAnnotations(annotations, view, text.between);

  // The room for the axes.
  const ownGutter = longestText(ticks.map((tick) => tick.text)) + 1;
  const outside = upright && !valueAxis.hidden && valueAxis.placement !== "inside";
  const firstSide = valueAxis.side ?? "start";
  const gutters = { start: 0, end: 0 };
  if (outside) {
    gutters[firstSide] = Math.max(ownGutter, groupValue?.least?.gutter ?? 0);
    if (end) {
      const other = firstSide === "start" ? "end" : "start";
      gutters[other] = longestText(endTicks.map((tick) => tick.text)) + 1;
    }
  } else if (!upright && indexAxis.labels !== "none") {
    gutters.start =
      longestText(indexTicks.map((tick) => tick.text)) + 2 + (indexAxis.icons ? 3 : 0);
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
        title: valueAxis.title !== undefined,
      });

  const [low, high] = ownDomain;
  const report = groupValue?.report;
  useEffect(() => {
    report?.(id, { gutter: ownGutter, domain: [low, high] });
    return () => report?.(id, null);
  }, [report, id, ownGutter, low, high]);

  const empty = !values.some((line) => line.some((own) => own !== null)) || order.length === 0;
  const beside = shown.filter((item) => !item.muted).length;
  const look: Look = {
    indexAxis,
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
    rowHeight: spansOf ? rowHeights[size] : Math.max(rowHeights[size], beside * 0.875 + 0.625),
    gutter: gutters.start,
    gutterEnd: gutters.end,
    foot,
    pointer,
    cursor,
    startsAtEnd: indexKind === "time",
    innerRef,
    scrollRef,
  };

  const legendElement =
    (legend ?? series.length > 1) ? (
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
  const titles = upright ? [valueAxis.title, end ? secondAxis?.title : undefined] : [];
  if (firstSide === "end") titles.reverse();

  const sentences = [
    summaryText ??
      summarizeSeries(
        order.map((row) => rows[row] as string),
        shown,
        shown.map((item) => order.map((row) => values[item.index]?.[row] ?? null)),
        { formatValue: (number, s) => formatValue(number, shown[s]?.index), text: ownText },
      ),
    summaryNote,
    ...[...added.values()].map((part) => part.summary),
  ];

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      classes={upright ? (select ? withAction : chartHeights)[size] : undefined}
      empty={empty}
      summaryText={sentences.filter(Boolean).join(" ")}
      descriptionId={descriptionId}
      moreRows={text.moreRows}
      table={empty ? undefined : (ownTable ?? tableOf())}
      after={<AnnotationList slot={slot} placed={annotated} />}
    >
      <ChartContext.Provider value={view}>
        <LookContext.Provider value={look}>
          <Cursor groupId={id} group={groupValue}>
            {legendPlacement === "top" ? legendElement : null}
            {titles.some(Boolean) ? (
              <div
                data-slot={`${slot}-axis-titles`}
                dir="ltr"
                className="-mb-1 flex shrink-0 justify-between gap-4 font-medium text-muted-foreground"
              >
                {titles.map((title, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: one for each side
                    key={i}
                    data-slot={`${slot}-axis-title`}
                    dir="auto"
                    className="min-w-0 truncate"
                  >
                    {title}
                  </span>
                ))}
              </div>
            ) : null}
            {legendPlacement === "end" ? (
              <div
                data-slot={`${slot}-body`}
                className="flex min-h-0 flex-auto flex-col gap-3 @sm:flex-row"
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
    return {
      head: [
        indexLabel ?? index,
        ...series.map((item) => item.label),
        ...(hasTotal ? [text.total] : []),
      ],
      rows: rows.map((header, row) => {
        const sum = hasTotal ? totalOf(row) : null;
        return {
          header,
          cells: [
            ...series.map((item) => {
              const note =
                values[item.index]?.[row] == null ? undefined : noteAt?.(item.index, row, places);
              return `${cellText(item.index, row)}${note ? ` (${note})` : ""}`;
            }),
            ...(hasTotal ? [sum === null ? noValueLabel : formatValue(sum)] : []),
          ],
        };
      }),
    };
  }
});

const subscribeNothing = () => () => {};
const nothing = () => null;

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
  const panel = useContext(ChartPanelContext);
  const { visible, plotRef, rows, ids } = frame;
  const { cursor: own, innerRef, scrollRef } = look;
  const [, setScrolled] = useState(0);

  const others = useSyncExternalStore(
    group?.store.subscribe ?? subscribeNothing,
    group?.store.get ?? nothing,
    nothing,
  );
  const placeIn = (row: number) => {
    const at = frame.indexScale.values[row];
    return look.startsAtEnd && typeof at === "number" ? at : (ids[row] as string);
  };
  const followedRow =
    others && others.chart !== groupId
      ? visible.findIndex((row) => placeIn(row) === others.at)
      : -1;

  const rowAt = (pointer: ChartPointer): number | null => {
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
    if (inner.y > inner.height) return null;
    if (own.locate) return own.locate(inner);
    if (look.pointer === "mark") {
      const marks = frame.series.flatMap(({ hidden, muted, index, axis }) =>
        hidden || muted
          ? []
          : visible.flatMap((row) => {
              const span = frame.spanAt(index, row);
              return span ? [{ row, point: frame.point(row, span.to, axis) }] : [];
            }),
      );
      const near = nearestPoint(
        inner,
        marks.map(({ point }) => point),
      );
      return near === null ? null : (marks[near]?.row ?? null);
    }
    const along = frame.orientation === "vertical" ? inner.x / inner.width : inner.y / inner.height;
    return frame.indexScale.nearest(along * 100);
  };
  const toIndex = (row: number | null | undefined) =>
    row === null || row === undefined ? null : visible.indexOf(row);

  const textAt = (row: number) => {
    if (own.textAt) return own.textAt(row);
    const parts = [
      ...frame
        .details(row)
        .map(({ label, text, note }) => `${label} ${text}${note ? ` ${note}` : ""}`),
      ...frame.remarks(row),
      ...(frame.selected === row ? [look.text.selected] : []),
    ];
    return `${rows[row]}: ${parts.join(", ")}`;
  };
  const pick = own.onPick ?? frame.select;
  const { step } = own;
  const cursor = useChartCursor({
    items: visible.map((row) => ids[row] as string),
    plotRef,
    locate: (pointer) => toIndex(rowAt(pointer)),
    textAt: (i) => textAt(visible[i] as number),
    start: toIndex(own.start ?? frame.selected),
    step: step
      ? (from, key) => {
          const to = step(visible[from] as number, key);
          const at = toIndex(to);
          return at === null || at < 0 ? null : at;
        }
      : undefined,
    onPick: pick ? (i) => pick(visible[i] as number) : undefined,
    pinnable: look.tooltip?.pinnable,
    followed: followedRow < 0 ? null : followedRow,
    onActiveChange: group
      ? (i) => group.store.set(groupId, i === null ? null : placeIn(visible[i] as number))
      : undefined,
  });

  const row = cursor.active === null ? null : (visible[cursor.active] ?? null);
  const first = toIndex(own.start ?? frame.selected);
  const current =
    visible[cursor.index ?? (first !== null && first >= 0 ? first : visible.length - 1)] ?? 0;

  const inView = (place: number) => {
    const box = scrollRef.current;
    if (!look.rowWidth || !box || !(box.clientWidth > 0)) return place;
    const at = ((place / 100) * box.scrollWidth - box.scrollLeft) / box.clientWidth;
    return Math.min(100, Math.max(0, at * 100));
  };
  const active: ChartActiveView = {
    row,
    current,
    own: cursor.inUse,
    pinned: cursor.pinned,
    show: (next) => {
      const at = visible.indexOf(next);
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
  const at = row === null ? null : frame.x(row);
  useBrowserLayoutEffect(() => {
    const box = scrollRef.current;
    if (!scrolls || at === null || !box) return;
    const place = (at / 100) * box.scrollWidth;
    const room = box.clientWidth * 0.1;
    if (place < box.scrollLeft + 1) box.scrollLeft = place - room;
    else if (place > box.scrollLeft + box.clientWidth - 1) {
      box.scrollLeft = place - box.clientWidth + room;
    }
  }, [scrolls, at, scrollRef]);

  // For what works on the chart from outside: always the latest of it.
  const latest = useRef({ frame, active });
  useBrowserLayoutEffect(() => {
    latest.current = { frame, active };
  });
  const register = panel?.register;
  useEffect(() => {
    const element = plotRef.current?.closest("figure");
    if (!register || !element) return;
    register({
      element,
      get label() {
        return latest.current.frame.label;
      },
      get rows() {
        return latest.current.frame.rows;
      },
      get series() {
        return latest.current.frame.series;
      },
      get values() {
        return latest.current.frame.values;
      },
      get visible() {
        return latest.current.frame.visible;
      },
      show: (next) => latest.current.active.show(next),
      hide: () => latest.current.active.hide(),
    });
    return () => register(null);
  }, [register, plotRef]);

  return <ChartActiveContext.Provider value={active}>{children}</ChartActiveContext.Provider>;
}

/** The plot with its axes, and below it what is added to the chart. */
function Stage({ children }: { children: ReactNode }) {
  const { slot, orientation, visible } = useChartFrame("ChartFrame");
  const { gutter, gutterEnd, rowHeight, foot } = useLook();
  const level = orientation === "horizontal";
  return (
    <div
      data-slot={`${slot}-stage`}
      // The base of a flexible height, so that one in the caller's className still wins.
      className="@container flex min-h-0 min-w-0 flex-auto flex-col"
      style={
        level ? { flexBasis: `${visible.length * rowHeight + foot + 0.5}rem` } : { flexBasis: 0 }
      }
    >
      <div
        data-slot={`${slot}-stage-grid`}
        className="mr-(--chart-gutter-end) ml-(--chart-gutter) grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] [grid-template-areas:'above'_'plot']"
        style={
          {
            "--chart-gutter": level
              ? gutter
                ? `min(${gutter}ch, 12rem, 40cqi)`
                : "0px"
              : gutterOf(gutter),
            "--chart-gutter-end": gutterOf(gutterEnd),
          } as CSSProperties
        }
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
  const { cursor, own } = useChartActive("ChartPlot");
  const group = useContext(ChartGroupContext);
  const { slot, visible, orientation, plotRef } = frame;
  const { gutter, gutterEnd, foot, rowWidth, scrollRef, innerRef, valueAxis, startsAtEnd } = look;
  const upright = orientation === "vertical";
  const count = visible.length;

  // The latest rows of a time axis are what one came for.
  useBrowserLayoutEffect(() => {
    const box = scrollRef.current;
    if (rowWidth && startsAtEnd && box) box.scrollLeft = box.scrollWidth;
  }, [rowWidth, startsAtEnd, scrollRef]);

  const { groups, indexAxis } = look;
  const { group: _, ...indexProps } = indexAxis;
  const { ticks: _ticks, reverse: _reverse, ...valueProps } = valueAxis;
  const names = <ChartIndexAxis {...indexProps} groups={groups} />;
  const numbers = <ChartValueAxis {...valueProps} />;
  const tooltip = look.tooltip && (own || group?.tooltip === "each") ? look.tooltip : null;

  return (
    <div
      ref={plotRef}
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
          "--chart-gutter": upright ? gutterOf(gutter) : `min(${gutter}ch, 12rem, 66.667cqi)`,
          "--chart-gutter-end": gutterOf(gutterEnd),
          "--chart-foot": `${foot}rem`,
        } as CSSProperties
      }
      {...cursor.plot}
    >
      {upright ? (
        <>
          {numbers}
          {frame.valueScales.end ? (
            <ChartValueAxis
              scale="end"
              side={valueAxis.side === "end" ? "start" : "end"}
              placement={valueAxis.placement}
              hidden={valueAxis.hidden}
            />
          ) : null}
        </>
      ) : (
        names
      )}
      <div
        ref={scrollRef}
        data-slot={`${slot}-scroll`}
        className={cn(
          "absolute inset-0 grid",
          // Room above for the dots and texts at the upper edge, which a scroll box cuts.
          rowWidth && "-top-2 overflow-x-auto overflow-y-hidden pt-2 [scrollbar-width:thin]",
        )}
      >
        {/* As large as the plot, so that focus scrolls all of it into view, with the axis below. Unseen: the ring after it stands for it. In here, because a box that scrolls needs something in it that takes the focus. The position is written out because styles/build.css leaves Tailwind's word for it out. */}
        <input
          data-slot={`${slot}-cursor`}
          className="peer pointer-events-none [position:sticky] left-0 z-1 m-0 h-[calc(100%-var(--chart-foot))] w-[100cqi] scroll-mt-1 scroll-mb-8 self-start opacity-0 outline-none [grid-area:1/1]"
          aria-label={frame.label}
          aria-describedby={frame.descriptionId}
          {...cursor.input}
        />
        <span
          data-slot={`${slot}-ring`}
          aria-hidden="true"
          className={cn(
            "pointer-events-none [position:sticky] left-0 z-1 h-[calc(100%-var(--chart-foot))] w-[100cqi] self-start rounded-md [grid-area:1/1]",
            // A scroll box would cut one that lies outside.
            rowWidth
              ? "peer-focus-visible:outline-[3px] peer-focus-visible:outline-ring peer-focus-visible:-outline-offset-[3px]"
              : "peer-focus-visible:outline-hidden peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring",
          )}
        />
        <div
          data-slot={`${slot}-inner`}
          className="@container relative h-full min-w-0 [grid-area:1/1]"
          style={rowWidth ? { width: `max(100%, ${count} * ${rowWidth})` } : undefined}
        >
          <div
            ref={innerRef}
            data-slot={`${slot}-plot`}
            className="absolute inset-x-0 top-0 bottom-(--chart-foot)"
            style={{ "--chart-width": "100cqi" } as CSSProperties}
          >
            <Selected />
            {children}
            <ChartGuide show={look.guide} />
            <ActiveDots />
          </div>
          {upright ? names : numbers}
        </div>
      </div>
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
  const { slot, selected, orientation, mode, band, x } = useChartFrame("ChartPlot");
  const at = selected === null ? Number.NaN : x(selected);
  if (!(at >= -1e-6 && at <= 100 + 1e-6)) return null;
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
          ? { left: `${round(at - band / 2)}%`, width: `${round(band)}%` }
          : { top: `${round(at - band / 2)}%`, height: `${round(band)}%` }
      }
    />
  );
}

/** A dot with a halo on each line, at the row one is on. */
function ActiveDots() {
  const { slot, series, values, spanAt, point } = useChartFrame("ChartPlot");
  const { row } = useChartActive("ChartPlot");
  if (row === null) return null;
  return (
    <>
      {series.map((item) => {
        const { hidden, muted, swatch, index, axis } = item;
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
  const { slot, rows, selected, select } = useChartFrame("ChartFrame");
  const { row } = useChartActive("ChartFrame");
  const { text } = useLook();
  // It outlives the tooltip, which the press on the button takes away.
  const [last, setLast] = useState<number | null>(null);
  if (row !== null && row !== last) setLast(row);
  const at = row ?? last ?? selected;
  const name = at === null ? undefined : rows[at];
  return (
    <MarkAction
      slot={`${slot}-action`}
      text={name ?? text.choose}
      actionLabel={
        name === undefined
          ? undefined
          : fillTemplate(at === selected ? text.deselect : text.select, { name })
      }
      onAction={at === null ? undefined : () => select?.(at)}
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
