import type { ChartFrameView } from "../hooks/chart-context.js";
import type { ChartScale } from "./chart-scales.js";
import { round } from "./chart-utils.js";

/**
 * One box in the units of the axes. A side that is left out has no limit. On an axis of names `from` and `to` are row
 * numbers and both belong to it, on one of times they are milliseconds since 1970.
 */
export interface ChartSelectionArea {
  from?: number | undefined;
  to?: number | undefined;
  low?: number | undefined;
  high?: number | undefined;
}

/** What is selected: the box, and in mode "add" those from before it. */
export interface ChartSelectionBoxValue extends ChartSelectionArea {
  kept?: readonly ChartSelectionArea[] | undefined;
}

/** From where to where, in percent of the plot. An end without a limit is infinite. */
export type SelectionSpan = readonly [from: number, to: number];

/** From the left and from the top, whichever way the chart runs. */
export interface SelectionRect {
  x: SelectionSpan;
  y: SelectionSpan;
}

/** Which side of a box a pointer has: -1 the left or upper one, 1 the other, 0 neither. */
export interface SelectionGrip {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

export interface SelectionPlace {
  row: number;
  x: number;
  y: number;
}

/** More rows than these, and the keyboard goes from tick to tick. */
const ROW_STEPS = 60;
const EPSILON = 1e-6;

const isLevel = ({ orientation }: ChartFrameView) => orientation === "horizontal";
const hasNames = ({ indexTicks }: ChartFrameView) => indexTicks.some(({ row }) => row !== null);
/** Whether large values are at the left or at the top. */
const isFlipped = ({ y, valueScales }: ChartFrameView) => {
  const [low, high] = valueScales.start.domain;
  return y(low) > y(high);
};

/** Where a box lies now. */
export function rectOf(frame: ChartFrameView, area: ChartSelectionArea): SelectionRect {
  const at = (value: number | undefined, place: (value: number) => number, none: number) => {
    const found = value === undefined ? Number.NaN : place(value);
    return Number.isNaN(found) ? none : found;
  };
  const half = hasNames(frame) ? 0.5 : 0;
  const index: SelectionSpan = [
    at(area.from, (value) => frame.indexScale.at(value - half), -Infinity),
    at(area.to, (value) => frame.indexScale.at(value + half), Infinity),
  ];
  const [start, end] = isFlipped(frame) ? [area.high, area.low] : [area.low, area.high];
  const value: SelectionSpan = [at(start, frame.y, -Infinity), at(end, frame.y, Infinity)];
  return isLevel(frame) ? { x: value, y: index } : { x: index, y: value };
}

/** The value at a place, no finer than a pointer is. Away from the middle, so that what is in the box stays in it. */
function valueAt(scale: ChartScale, percent: number, end: boolean, moved: boolean): number {
  // Exactly, because marks lie on the edges of a plot.
  if (percent === 0 || percent === -Infinity) return scale.domain[0];
  if (percent === 100 || percent === Infinity) return scale.domain[1];
  const fine = Math.abs(scale.invert(percent + 0.05) - scale.invert(percent - 0.05));
  const unit = 10 ** Math.floor(Math.log10(fine));
  const count = scale.invert(percent) / unit;
  const whole = moved
    ? Math.round(count)
    : end
      ? Math.ceil(count - EPSILON)
      : Math.floor(count + EPSILON);
  return Number((whole * unit).toPrecision(15));
}

/**
 * The box at a place, in the units of the axes. On an axis of names it takes every row that it touches. `moved` keeps
 * the size of a box that only went elsewhere.
 */
export function areaOf(
  frame: ChartFrameView,
  { x, y }: SelectionRect,
  axis: "both" | "index" | "value",
  moved = false,
): ChartSelectionArea {
  const [index, value] = isLevel(frame) ? [y, x] : [x, y];
  const area: ChartSelectionArea = {};
  if (axis !== "value") {
    const { indexScale: scale, rows } = frame;
    if (hasNames(frame)) {
      const slack = moved ? 0.5 : EPSILON;
      const row = (at: number) => Math.min(rows.length - 1, Math.max(0, at));
      area.from = row(Math.floor(scale.invert(index[0]) + 0.5 + slack));
      area.to = Math.max(area.from, row(Math.ceil(scale.invert(index[1]) - 0.5 - slack)));
    } else {
      area.from = valueAt(scale, index[0], false, moved);
      area.to = valueAt(scale, index[1], true, moved);
    }
  }
  if (axis !== "index") {
    const scale = frame.valueScales.start;
    const [low, high] = isFlipped(frame) ? [100 - value[1], 100 - value[0]] : value;
    area.low = valueAt(scale, low, false, moved);
    area.high = valueAt(scale, high, true, moved);
  }
  return area;
}

/** Where every row can be met: at the marks, or at the end of each of its values. Rows without a value have no place. */
export function placesOf(frame: ChartFrameView): SelectionPlace[] {
  if (frame.marks) return frame.marks.map(({ row, x, y }) => ({ row, x, y }));
  const shown = frame.series.filter(({ hidden, muted }) => !hidden && !muted);
  return frame.order.flatMap((row) =>
    shown.flatMap(({ index, axis }) => {
      const span = (frame.values[index]?.[row] ?? null) === null ? null : frame.spanAt(index, row);
      const at = span && frame.point(row, span.to, axis);
      return at && !Number.isNaN(at.x + at.y) ? [{ row, x: at.x, y: at.y }] : [];
    }),
  );
}

const within = ([from, to]: SelectionSpan, at: number) =>
  at >= from - EPSILON && at <= to + EPSILON;

/** The rows with a place in one of the boxes, in the order of the data. */
export function rowsWithin(
  places: readonly SelectionPlace[],
  rects: readonly SelectionRect[],
): number[] {
  const found = new Set<number>();
  for (const { row, x, y } of places) {
    if (rects.some((rect) => within(rect.x, x) && within(rect.y, y))) found.add(row);
  }
  return [...found].sort((a, b) => a - b);
}

/** What a pointer has of a box: a side, a corner or its inside. `size` is the plot's in pixels. Null beside it. */
export function gripAt(
  { x, y }: SelectionRect,
  at: { x: number; y: number },
  size: { width: number; height: number },
): SelectionGrip | null {
  const side = ([from, to]: SelectionSpan, place: number, length: number) => {
    const before = ((place - from) / 100) * length;
    const after = ((to - place) / 100) * length;
    if (before < -6 || after < -6) return null;
    // A small box keeps an inside to move it by.
    const reach = Math.min(10, (before + after) / 3);
    return before <= reach && before <= after ? -1 : after <= reach ? 1 : 0;
  };
  const across = side(x, at.x, size.width);
  const down = side(y, at.y, size.height);
  return across === null || down === null ? null : { x: across, y: down };
}

/** The box after its grip went `by` percent. A side may pass the other one; a whole box stops at the edges of the plot. */
export function dragged(
  rect: SelectionRect,
  grip: SelectionGrip,
  by: { x: number; y: number },
): SelectionRect {
  const inside = (at: number) => Math.min(100, Math.max(0, at));
  const whole = grip.x === 0 && grip.y === 0;
  const move = ([from, to]: SelectionSpan, side: -1 | 0 | 1, way: number): SelectionSpan => {
    if (whole) {
      const step = Math.min(
        Math.max(way, Number.isFinite(from) ? Math.min(0, -from) : way),
        Number.isFinite(to) ? Math.max(0, 100 - to) : way,
      );
      return [from + step, to + step];
    }
    const ends = [side < 0 ? inside(from + way) : from, side > 0 ? inside(to + way) : to] as const;
    return ends[0] <= ends[1] ? ends : [ends[1], ends[0]];
  };
  return { x: move(rect.x, grip.x, by.x), y: move(rect.y, grip.y, by.y) };
}

/** Where a key takes a corner of the box from `at`: to the next row, or with many rows to the next tick. */
export function nextStop(frame: ChartFrameView, along: "x" | "y", at: number, way: 1 | -1): number {
  const onIndex = isLevel(frame) === (along === "y");
  const stops =
    onIndex && frame.order.length <= ROW_STEPS
      ? frame.order.map(frame.x)
      : [0, 100, ...(onIndex ? frame.indexTicks : frame.ticks).map(({ place }) => place)];
  const ahead = stops.filter(
    (place) => place >= -EPSILON && place <= 100 + EPSILON && (place - at) * way > EPSILON,
  );
  return ahead.length > 0 ? at + way * Math.min(...ahead.map((place) => Math.abs(place - at))) : at;
}

/** All boxes of a selection, the newest last. */
export function areasOf(value: ChartSelectionBoxValue | null): readonly ChartSelectionArea[] {
  if (!value) return [];
  const { kept = [], ...area } = value;
  return [...kept, area];
}

/** The selection that these boxes make. */
export function boxOf(areas: readonly ChartSelectionArea[]): ChartSelectionBoxValue | null {
  const last = areas[areas.length - 1];
  if (!last) return null;
  return areas.length > 1 ? { ...last, kept: areas.slice(0, -1) } : last;
}

/** The same for the same boxes with the same rows in them. */
export const keyOf = (value: ChartSelectionBoxValue | null, rows: readonly number[]) =>
  `${JSON.stringify(value)} ${rows.join()}`;

/** A box between two corners. */
export const rectBetween = (
  a: { x: number; y: number },
  b: { x: number; y: number },
): SelectionRect => ({
  x: [Math.min(a.x, b.x), Math.max(a.x, b.x)],
  y: [Math.min(a.y, b.y), Math.max(a.y, b.y)],
});

/** The pointer that shows what a drag would do. */
export function pointerFor({ x, y }: SelectionGrip): string {
  if (x && y) return x === y ? "nwse-resize" : "nesw-resize";
  return x ? "ew-resize" : y ? "ns-resize" : "move";
}

/** Whether a drag belongs to the zoom of the same chart until Select is pressed. */
export const hasZoom = ({ plotRef }: ChartFrameView) =>
  Boolean(plotRef.current?.closest("figure")?.querySelector('[data-slot^="chart-zoom"]'));

/** A pointer in percent of the plot, whose size in pixels it brings along. */
export interface SelectionPointer {
  x: number;
  y: number;
  size: { width: number; height: number };
}

/** Where an event is in the plot, which is wider than what shows when it scrolls. Null while it has no size. */
export function placeIn(
  { plotRef, slot }: ChartFrameView,
  { clientX, clientY }: { clientX: number; clientY: number },
): SelectionPointer | null {
  const size = plotRef.current
    ?.querySelector(`[data-slot="${slot}-plot"]`)
    ?.getBoundingClientRect();
  if (!size || !(size.width > 0 && size.height > 0)) return null;
  return {
    x: ((clientX - size.left) / size.width) * 100,
    y: ((clientY - size.top) / size.height) * 100,
    size,
  };
}

/** What shows of a side. */
export const shownSpan = ([from, to]: SelectionSpan) => {
  const start = Math.min(100, Math.max(0, from));
  return { start, end: Math.min(100, Math.max(start, to)) };
};

/**
 * A CSS mask that leaves the marks in the boxes as they are, and a quarter of all others. It reaches a little beyond the
 * plot, for the dots on its edges.
 */
export function maskOf(rects: readonly SelectionRect[]): string {
  const place = (span: SelectionSpan) => {
    const { start, end } = shownSpan(span);
    const length = end - start;
    if (length > 99.999) return ["-12px", "calc(100% + 24px)"];
    // In CSS a percentage counts what is left beside the image.
    return [`${round((start / (100 - length)) * 100)}%`, `${round(length)}%`];
  };
  const layer = (alpha: number, [left, width]: string[], [top, height]: string[]) =>
    `linear-gradient(rgb(0 0 0/${alpha}) 0 0) ${left} ${top}/${width} ${height} no-repeat border-box no-clip`;
  return [
    ...rects.map(({ x, y }) => layer(1, place(x), place(y))),
    layer(0.25, place([0, 100]), place([0, 100])),
  ].join();
}
