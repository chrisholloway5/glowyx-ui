"use client";

import { type KeyboardEvent, type RefObject, useEffect, useMemo, useRef } from "react";
import { type Point, round } from "../lib/chart-utils.js";
import type { GeoView } from "../lib/geo-projection.js";
import { mapStep } from "../lib/mark-steps.js";
import {
  type ChartCursor,
  type ChartPointer,
  nearestPoint,
  useChartCursor,
} from "./use-chart-cursor.js";
import { type PanZoomView, type UsePanZoomReturn, usePanZoom } from "./use-pan-zoom.js";

/** A place that the reader can be on, in the units of the map: `map.project` gives them, or `geoCenter` for an area. */
export interface MapMark extends Point {
  id: string;
  /** Null for a missing one, which comes last. */
  value: number | null;
}

/** A pointer over the map: the place under it in the map's units, and how many pixels one of them is on the screen. */
export interface MapPointer extends Point {
  scale: number;
  pointer: ChartPointer;
}

export interface UseMapFrameOptions {
  /** From `projection(…).fit(…)`. Keep it in a `useMemo`: shapes are drawn again when it changes. */
  map: GeoView;
  /** In any order. Every place in what follows is one in this list. */
  marks: readonly MapMark[];
  /** What the slider says on a mark. */
  textAt: (mark: number) => string;
  onPick?: ((mark: number) => void) | undefined;
  /** Where the reader begins, such as the picked mark. Default the one with the largest value. */
  start?: number | null | undefined;
  /** Which mark a pointer means. Default the nearest one within 24 pixels. */
  locate?: ((at: MapPointer) => number | null) | undefined;
  /** Whether people can enlarge the map. Default false. */
  zoom?: boolean | undefined;
  /** Default 8. */
  maxZoom?: number | undefined;
}

export interface MapFrameView {
  map: GeoView;
  /** The mark that shows, or null. None while the map is dragged. */
  active: number | null;
  /** The mark the reader is on, or was on last: for a MarkAction. */
  last: number | null;
  /** Where a place of the map stands in the plot, in percent, whatever part of it shows. Marks in HTML keep their size so. */
  place: (point: Point) => Point;
  /** What shows of the map. */
  view: PanZoomView;
  canZoom: boolean;
  maxZoom: number;
  /** Moves the view by code, such as `showArea` to open a group of marks. */
  pan: UsePanZoomReturn;
  /** For `geoPath`, `outlinePath` and `dotsPath`: fine enough for the largest zoom. */
  detail: number;
  cursor: ChartCursor;
  plotRef: RefObject<HTMLDivElement | null>;
}

/** So close to the edge, in percent, a mark is brought further in, or its tooltip would hide it. */
const EDGE = 8;
const KEY_ZOOM = 1.5;
/** Longer than a glide, in ms. */
const SOON = 500;
const isSoonAfter = (time: number) => Date.now() - time < SOON;

/** Two maps that put these places at the same points are the same map. */
const placesOf = (map: GeoView) =>
  JSON.stringify([
    map.name,
    map.width,
    map.height,
    map.project({ longitude: map.center, latitude: 0 }),
    map.project({ longitude: map.center + 10, latitude: 10 }),
  ]);

/**
 * What a map with marks on it does: the part that shows, and the reader who walks the marks. The slider goes from the
 * largest value to the smallest, since a map has no order of its own; the arrow keys go to the next mark that way. A mark
 * out of view is brought in. Hand the answer to a MapFrame.
 */
export function useMapFrame({
  map,
  marks,
  textAt,
  onPick,
  start,
  locate,
  zoom = false,
  maxZoom = 8,
}: UseMapFrameOptions): MapFrameView {
  const plotRef = useRef<HTMLDivElement>(null);
  const pan = usePanZoom({
    content: { width: map.width, height: map.height },
    maxZoom,
    disabled: !zoom,
    // A step during another glide looked at a view that was on its way.
    onViewCommitted: (next) => {
      if (isSoonAfter(stepped.current)) bringIn(next);
    },
  });
  const { view } = pan;
  /** When the keyboard last went to another mark. */
  const stepped = useRef(0);

  /** The marks as the slider has them. */
  const order = useMemo(() => {
    const rank = (i: number) => marks[i]?.value ?? Number.NEGATIVE_INFINITY;
    // Two without a value would make NaN.
    return marks.map((_, i) => i).sort((a, b) => (rank(a) === rank(b) ? a - b : rank(b) - rank(a)));
  }, [marks]);
  const step = useMemo(() => mapStep(order.map((i) => marks[i] as MapMark)), [order, marks]);

  const place = ({ x, y }: Point, { zoom, ...middle }: PanZoomView = view) => ({
    x: round(50 + (x / map.width - middle.x) * zoom * 100),
    y: round(50 + (y / map.height - middle.y) * zoom * 100),
  });

  const meant = (pointer: ChartPointer) => {
    if (!locate)
      return nearestPoint(
        pointer,
        marks.map((mark) => place(mark)),
      );
    const scale = (pointer.width / map.width) * view.zoom;
    return locate({
      x: view.x * map.width + (pointer.x - pointer.width / 2) / scale,
      y: view.y * map.height + (pointer.y - pointer.height / 2) / scale,
      scale,
      pointer,
    });
  };
  const markOf = (at: number | null) => (at === null ? null : (order[at] ?? null));

  const cursor = useChartCursor({
    items: order.map((i) => (marks[i] as MapMark).id),
    plotRef,
    start: typeof start === "number" ? Math.max(0, order.indexOf(start)) : 0,
    step,
    locate: (pointer) => {
      const mark = meant(pointer);
      return mark === null ? null : order.indexOf(mark);
    },
    textAt: (at) => textAt(order[at] as number),
    onPick: onPick ? (at) => onPick(order[at] as number) : undefined,
  });

  // Another map begins with all of it. By its places and not by the object, which is often a new one of the same map.
  const places = placesOf(map);
  const drawn = useRef(places);
  const { fit, showArea } = pan;
  useEffect(() => {
    if (drawn.current === places) return;
    drawn.current = places;
    fit();
  }, [places, fit]);

  const reached = cursor.byPointer ? null : markOf(cursor.active);
  const bringIn = (from: PanZoomView) => {
    const mark = reached === null ? undefined : marks[reached];
    if (!mark || from.zoom <= 1) return;
    const { x, y } = place(mark, from);
    if (Math.max(Math.abs(x - 50), Math.abs(y - 50)) <= 50 - EDGE) return;
    // An area without a size keeps the zoom.
    showArea({ x: mark.x / map.width, y: mark.y / map.height, width: 0, height: 0 });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a step brings a mark in; a drag may leave it behind
  useEffect(() => {
    if (reached === null) return;
    stepped.current = Date.now();
    bringIn(view);
    // eslint-disable-next-line -- only a step brings a mark in; a drag may leave it behind
  }, [reached]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    // Round the reader's mark, or it would leave the frame, and its tooltip would stand beside the map.
    const mark = reached === null ? undefined : marks[reached];
    const at = mark && { x: mark.x / map.width, y: mark.y / map.height };
    if (event.key === "+" || event.key === "=") pan.zoomBy(KEY_ZOOM, at);
    else if (event.key === "-") pan.zoomBy(1 / KEY_ZOOM, at);
    else if (event.key === "0") pan.fit();
    else return;
    event.preventDefault();
  };

  return {
    map,
    active: pan.dragging ? null : markOf(cursor.active),
    last: markOf(cursor.index),
    place: (point) => place(point),
    view,
    canZoom: zoom,
    maxZoom,
    pan,
    detail: zoom ? 0.3 / maxZoom : 0.3,
    // The type of `plot` has no keys, but whoever spreads it onto the plot takes them along.
    cursor: zoom ? { ...cursor, plot: { ...cursor.plot, ...{ onKeyDown } } } : cursor,
    plotRef,
  };
}
