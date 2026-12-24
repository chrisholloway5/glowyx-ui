"use client";

import {
  createContext,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { SeriesStyle } from "../lib/chart-marks.js";
import type { ChartScale, IndexScale } from "../lib/chart-scales.js";
import type { StackSpan } from "../lib/chart-shapes.js";
import type { Point } from "../lib/chart-utils.js";
import type { ChartCursor } from "./use-chart-cursor.js";
import type { ChartAnimate } from "./use-chart-motion.js";
import type { ChartRange, ChartRangeState } from "./use-chart-range.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** Which of a chart's two value axes: at the left, or at the right. Plots aren't mirrored. */
export type ChartAxisSide = "start" | "end";

/** What stands before a series' name: a line, a bar, an area, a shape, or a plain dot or cell. */
export type ChartSwatchKind = "line" | "bar" | "area" | "point" | "dot" | "cell";

/** One series as the chart draws it. */
export interface ChartSeriesView extends SeriesStyle {
  key: string;
  label: string;
  /** Its place among all series, hidden ones too: its colour, dash and fill come from it. */
  index: number;
  /** Whether the reader has switched it off. */
  hidden: boolean;
  /** Whether another series is pointed at in the legend. */
  dimmed: boolean;
  /** Whether it is background: drawn thin and grey, and left out of the tooltip. */
  muted: boolean;
  axis: ChartAxisSide;
  swatch: ChartSwatchKind;
}

/** A line of the tooltip. The slider says the same words. */
export interface ChartDetail {
  key: string;
  label: string;
  value: number | null;
  /** The value as written, or the text for a missing one. */
  text: string;
  /** What stands after the value in grey, such as a share. */
  note?: string | undefined;
  /** The series it belongs to, whose swatch it then has. */
  series?: ChartSeriesView | undefined;
  /** Whether it is the sum of the others: it then stands last, under a line. */
  total?: boolean | undefined;
}

/** A line of the tooltip as a chart hands it over: `series` may be a place among the chart's series. */
export interface ChartGivenDetail extends Omit<ChartDetail, "series"> {
  /** The series it belongs to, whose swatch it then has. While that one is switched off, the line isn't there. */
  series?: number | ChartSeriesView | undefined;
}

export interface ChartTick {
  value: number;
  /** In percent of the plot: from the top on a value axis that goes up, else from the left. */
  place: number;
  text: string;
  /** On an axis of times that runs from left to right: the day or the year it is in, only where that changes. */
  major?: string | undefined;
}

/** One mark that the reader can be on, in a chart that has several in a row, or marks that belong to no series. */
export interface ChartFrameMark {
  /** Tells it apart from all others, also when the data changes. */
  id: string;
  /** The row it stands for: the other charts of a group show that one, and the tooltip begins with its name. */
  row: number;
  /** The place of its series, when it has one. */
  series?: number | undefined;
  /** Its middle and its size in percent of the plot: from the left and from the top, whichever way the chart runs. */
  x: number;
  y: number;
  width?: number | undefined;
  height?: number | undefined;
  /** Default the name of its row. */
  title?: string | undefined;
  /** Default the value of its series in that row, or what `details` of the chart has for the row. */
  details?: readonly ChartGivenDetail[] | undefined;
}

export interface ChartIndexTick {
  place: number;
  text: string;
  /** The day or the year it is in, only where that changes. */
  major?: string | undefined;
  /** Its row, on an axis of names. */
  row: number | null;
}

/** What a part inside a chart adds to it. */
export interface ChartContribution {
  /** Values that the value axis has to reach, such as a limit. */
  reach?: readonly number[] | undefined;
  /** What the slider says after a row's values, such as "1 note". */
  textAt?: ((row: number) => string | null) | undefined;
  /** A sentence for the end of the summary. */
  summary?: string | undefined;
}

/**
 * What a chart tells the parts inside it. It changes with the data, the range and the series that show, and not while a
 * pointer moves: that is `useChartActive`.
 *
 * Every place is in percent of the plot. A chart's marks ask `x` for a row and `y` for a value; in a horizontal chart
 * the rows run down and the values to the right, and `point` puts the two together for either.
 */
export interface ChartFrameView {
  /** What the data-slots of the parts begin with, such as "area-chart". */
  slot: string;
  label: string;
  /** The id of the text that describes the chart, when there is one. */
  descriptionId: string | undefined;
  orientation: "vertical" | "horizontal";
  mode: "point" | "band";
  size: "sm" | "md" | "lg";
  animate: ChartAnimate;
  /** The names of all rows, in full. */
  rows: readonly string[];
  /** What tells the rows apart: the field `idKey` names, or else the name as the data holds it. */
  ids: readonly string[];
  /** The rows that have a place, along the axis: in the data's order, or by time or number. */
  order: readonly number[];
  /** Those of `order` that are in sight. All of them unless a range is shown. */
  visible: readonly number[];
  /** All series. Leave out those that are `hidden`. */
  series: readonly ChartSeriesView[];
  /** The data's own numbers: for each series one for each row. */
  values: readonly (readonly (number | null)[])[];
  /** From where to where a value is drawn: a stack's layer, a floating bar, or from the axis's base. Null for a missing one. */
  spanAt(series: number, row: number): StackSpan | null;
  /** The place of a row along the index axis. NaN for one that has none. */
  x(row: number): number;
  /** The place of a value: from the top, or in a horizontal chart from the left. */
  y(value: number, axis?: ChartAxisSide): number;
  /** Both, for whichever way the chart runs. */
  point(row: number, value: number, axis?: ChartAxisSide): Point;
  /** The place of a name, a time or a number on the index axis. Null when the data has no such row. */
  placeOf(at: string | number): number | null;
  /** The same as the axis would write it: a time in full, a number in the index's format, a name as it is. */
  indexText(at: string | number): string;
  /** From where to where a row goes along the index axis: its band. A point begins and ends at its place. */
  extent(row: number): { from: number; to: number };
  /** The width of one row's band in percent, of the narrowest where they differ. 0 for points. */
  band: number;
  /** The value that bars and areas stand on: zero, or the end of the axis that is nearest to it. */
  base(axis?: ChartAxisSide): number;
  indexScale: IndexScale;
  valueScales: { start: ChartScale; end: ChartScale | null };
  ticks: readonly ChartTick[];
  endTicks: readonly ChartTick[];
  indexTicks: readonly ChartIndexTick[];
  range: ChartRangeState;
  hidden: readonly string[];
  setHidden(keys: readonly string[]): void;
  /** Names the series that stands out while the others fade, or null. */
  setEmphasis(key: string | null): void;
  /** The marks that the reader walks, where they aren't the rows. */
  marks: readonly ChartFrameMark[] | null;
  /** The id of the picked row or mark, or null. */
  picked: string | null;
  /** Picks a row or a mark by its id, or lets go of it. Undefined when nothing can be picked. */
  pick: ((id: string) => void) | undefined;
  /** The picked row, or null. Also null where marks are picked. */
  selected: number | null;
  /** Picks a row, or lets go of it when it is the picked one. Undefined when nothing can be picked. */
  select: ((row: number) => void) | undefined;
  /** Writes a value as the chart does. `series` is its place, for a series with a format of its own. */
  formatValue(value: number, series?: number): string;
  /** Writes a place on the value axis, such as a limit. It is a value, unless the chart draws shares of them. */
  formatLevel(value: number, axis?: ChartAxisSide): string;
  /** Reads a place on the value axis: a number, or on an axis of times a date. Null for neither. */
  readLevel(at: string | number): number | null;
  /** Whether the series lie on one another, so that an average is one of the whole. */
  stacked: boolean;
  /** The name of the sum of a row, such as "Total". */
  totalLabel: string;
  noValueLabel: string;
  locale: Intl.LocalesArgument;
  timeZone: string;
  /** What the tooltip lists for a row, and the slider says. */
  details(row: number): readonly ChartDetail[];
  /** What counts most when a tooltip has no room for all of them: large values, small ones, or those that come first. */
  detailRank: "largest" | "smallest" | "first";
  /** What is known of the row besides its values: events, notes, whether it is picked. */
  remarks(row: number): readonly string[];
  /** The box around the plot and the index axis. The pointer is followed on it. */
  plotRef: RefObject<HTMLDivElement | null>;
  /**
   * Listens on the plot before the chart's own cursor does, for a zoom or a drag: `stopPropagation` keeps an event from
   * the cursor, and so does `preventDefault` for a key. Call it in an effect; it returns what takes the listeners off.
   */
  addPlotHandlers(
    handlers: { [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void },
    options?: AddEventListenerOptions,
  ): () => void;
  /** Adds to the chart, or with null takes it back. Call it in an effect, with an id of `useId`. */
  contribute(id: string, contribution: ChartContribution | null): void;
}

/** Where the reader is. It changes with every row that a pointer crosses. */
export interface ChartActiveView {
  /** The row that shows, or null. */
  row: number | null;
  /**
   * The place of the series that is meant, or null: the one of the mark under a pointer in a chart with `pointer="mark"`,
   * or the one that the keyboard went to in a chart with `cursor.series`.
   */
  series: number | null;
  /** The mark that shows, in a chart with `marks`. */
  mark: ChartFrameMark | null;
  /** The name and the values of the row or the mark. Empty while none shows. */
  title: string;
  details: readonly ChartDetail[];
  /** The row of the slider, shown or not. */
  current: number;
  /** Whether `row` comes from this chart, and not from another one of its group. */
  own: boolean;
  /** Whether the tooltip is held, and what is in it can be pressed. */
  pinned: boolean;
  /** Shows a row, as a list beside the chart does. The focus stays where it is. */
  show(row: number): void;
  hide(): void;
  cursor: ChartCursor;
  /** Where a place of the plot is on the screen, in percent of what shows of a plot that scrolls sideways. */
  inView(place: number): number;
}

/** What a chart inside a group shares with the others. A Chart Group provides it. */
export interface ChartGroupValue {
  /** The row that a chart of the group is on, by its value on the index axis. */
  store: {
    subscribe(listener: () => void): () => void;
    get(): { chart: string; at: string | number } | null;
    /** Called by a chart that is used, and with null when it is left. */
    set(chart: string, at: string | number | null): void;
  };
  /** Which charts show a tooltip: the one in use, or each. Default "active". */
  tooltip?: "active" | "each" | undefined;
  /** Undefined leaves the range to each chart. */
  range?: ChartRange | undefined;
  onRangeChange?: ((range: ChartRange) => void) | undefined;
  /** Undefined leaves the series to each chart. */
  hiddenSeries?: readonly string[] | undefined;
  onHiddenSeriesChange?: ((keys: readonly string[]) => void) | undefined;
  /** What each chart takes at least, so that all line up: the axis's texts in characters, and the values it reaches. */
  least?: { gutter?: number | undefined; reach?: readonly number[] | undefined } | undefined;
  /** What a chart needs by itself, and null when it goes. */
  report?:
    | ((chart: string, needs: { gutter: number; domain: readonly [number, number] } | null) => void)
    | undefined;
}

/** A finished chart, for what works on one from outside: a file of it, or its sound. */
export interface ChartHandle {
  element: HTMLElement;
  label: string;
  rows: readonly string[];
  series: readonly ChartSeriesView[];
  values: readonly (readonly (number | null)[])[];
  /** Those of the rows that show. */
  visible: readonly number[];
  show(row: number): void;
  hide(): void;
}

/** What the panel around a chart knows. A Chart Panel provides it. */
export interface ChartPanelValue {
  /** The id of the panel's heading, which then names the chart. */
  titleId?: string | undefined;
  /** Whether the panel shows a table of the same numbers. The chart then leaves its hidden one out. */
  hasTable?: boolean | undefined;
  range?: ChartRange | undefined;
  onRangeChange?: ((range: ChartRange) => void) | undefined;
  hiddenSeries?: readonly string[] | undefined;
  onHiddenSeriesChange?: ((keys: readonly string[]) => void) | undefined;
  /** Hands over the chart when it is drawn, and null when it goes. */
  register?: ((chart: ChartHandle | null) => void) | undefined;
}

export const ChartContext = createContext<ChartFrameView | null>(null);
/** Apart from ChartContext, so that a moving pointer draws the tooltip and not the marks. */
export const ChartActiveContext = createContext<ChartActiveView | null>(null);
export const ChartGroupContext = createContext<ChartGroupValue | null>(null);
export const ChartPanelContext = createContext<ChartPanelValue | null>(null);

function within<T>(value: T | null, part: string): T {
  if (value) return value;
  throw new Error(
    `${part} has to stand inside a ChartFrame, or inside a chart that is made of one, such as AreaChart.`,
  );
}

/** The chart around a part: places, rows, series and scales. `part` is the part's name, for the error outside of a chart. */
export function useChartFrame(part = "useChartFrame"): ChartFrameView {
  return within(useContext(ChartContext), part);
}

/** Where the reader is in the chart around a part. A component that calls it renders with every step of the pointer. */
export function useChartActive(part = "useChartActive"): ChartActiveView {
  return within(useContext(ChartActiveContext), part);
}

/**
 * Hands a finished chart over to the Chart Panel around it, and takes it back when it goes. ChartFrame and ChartFigure do
 * it by themselves. The panel always reads the latest of `chart`. `null` hands over nothing.
 */
export function usePanelHandle(
  chart: Omit<ChartHandle, "element"> | null,
  find: () => HTMLElement | null | undefined,
): void {
  const register = useContext(ChartPanelContext)?.register;
  const latest = useRef({ chart, find });
  useBrowserLayoutEffect(() => {
    latest.current = { chart, find };
  });
  const has = chart !== null;
  useEffect(() => {
    const element = latest.current.find();
    if (!register || !has || !element) return;
    const now = () => latest.current.chart as Omit<ChartHandle, "element">;
    register({
      element,
      get label() {
        return now().label;
      },
      get rows() {
        return now().rows;
      },
      get series() {
        return now().series;
      },
      get values() {
        return now().values;
      },
      get visible() {
        return now().visible;
      },
      show: (row) => now().show(row),
      hide: () => now().hide(),
    });
    return () => register(null);
  }, [register, has]);
}

/** A value that the caller holds, or else we do. `undefined` means that the caller doesn't. */
export function useOwnState<T>(
  given: T | undefined,
  initial: T,
  onChange: ((next: T) => void) | undefined,
): [T, (next: T) => void] {
  const [own, setOwn] = useState(initial);
  return [
    given === undefined ? own : given,
    (next) => {
      if (given === undefined) setOwn(next);
      onChange?.(next);
    },
  ];
}

// The library has no Node types; bundlers replace this whole expression.
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/**
 * The series that marks draw: those of `keys` in that order, or all, and never a hidden one. A key that the chart doesn't
 * have draws nothing, and says so once while developing.
 */
export function shownSeries(
  frame: ChartFrameView,
  keys: readonly string[] | undefined,
  part: string,
): ChartSeriesView[] {
  if (!keys) return frame.series.filter(({ hidden }) => !hidden);
  return keys.flatMap((key) => {
    const found = frame.series.find((item) => item.key === key);
    if (!found && process.env.NODE_ENV !== "production" && !warned.has(`${part} ${key}`)) {
      warned.add(`${part} ${key}`);
      console.warn(
        `${part}: "${key}" is no series of the chart "${frame.label}". It has ${frame.series.map((item) => item.key).join(", ")}.`,
      );
    }
    return found && !found.hidden ? [found] : [];
  });
}

/** The rows to draw a line through: those in sight, and one more at either end, where the line leaves the plot. */
export function drawnRows({ order, visible }: ChartFrameView): readonly number[] {
  if (visible.length === order.length) return order;
  const first = order.indexOf(visible[0] ?? -1);
  if (first < 0) return [];
  return order.slice(Math.max(0, first - 1), first + visible.length + 1);
}
