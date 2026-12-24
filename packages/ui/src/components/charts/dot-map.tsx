"use client";

import { type CSSProperties, type ForwardedRef, forwardRef, useMemo, useRef } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { nearestPoint, useChartCursor } from "../../hooks/use-chart-cursor.js";
import type { PartProps } from "../../hooks/use-part.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { round } from "../../lib/chart-utils.js";
import { mapArcs, spreadPlaces } from "../../lib/dot-map-math.js";
import { type GeoArea, type GeoPlace, projection } from "../../lib/geo-projection.js";
import { dotsPath, type LandDotsNear, type LandDotsOptions } from "../../lib/land-dots.js";
import { mapStep } from "../../lib/mark-steps.js";
import type { Tone } from "../../lib/tone-styles.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { DotMapDrawing } from "./dot-map-drawing.js";
import { MarkAction } from "./mark-action.js";

/** A marked place. */
export interface DotMapPoint extends GeoPlace {
  id: string;
  name: string;
  /** A line about it, in the tooltip and for screen readers. */
  note?: string | undefined;
  /** Default the brand's colour. */
  tone?: Tone | undefined;
}

/** An arc between two points, by their ids. */
export interface DotMapLink {
  from: string;
  to: string;
}

export interface DotMapOwnProps
  extends Omit<ChartFigureProps, "label" | "format" | "locale" | "noValueLabel" | "animate">,
    Pick<LandDotsOptions, "density" | "dot"> {
  /** Names the map. Without it and without points the map is decoration. */
  label?: string | undefined;
  /** The marked places, some forty at most. */
  points?: readonly DotMapPoint[] | undefined;
  /** Arcs between points. */
  links?: readonly DotMapLink[] | undefined;
  /** What the map shows: "world", or the edges of an area in degrees. Default "world". */
  area?: GeoArea | undefined;
  /** Colours the land within `radius` kilometres of a place. */
  highlight?: readonly LandDotsNear[] | undefined;
  /** Sends a few rings out from a point when it is picked. Default "none". */
  pulse?: "none" | "selected" | undefined;
  /** The picked point's id, when you hold it. */
  value?: string | null | undefined;
  /** The point that is picked to begin with. */
  defaultValue?: string | null | undefined;
  /** Called with the picked point's id, and with null when it is picked again. With it points can be picked. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** A picture that says nothing: hidden from screen readers, without a pointer or a tab stop. */
  decorative?: boolean | undefined;
  /** The summary for screen readers. Default "{count} places, from {first} in the west to {last} in the east." */
  summaryLabel?: string | undefined;
  /** Heads the notes in the table. Default "Note". */
  noteLabel?: string | undefined;
  /** Stands before the places that a point's arcs lead to. Default "Links to". */
  linksLabel?: string | undefined;
  /** Names the button below the map. Default "Select {name}" and "Deselect {name}". */
  actionText?: ((name: string, picked: boolean) => string) | undefined;
  /** Stands in the button's place until a point was pointed at. */
  hintLabel?: string | undefined;
}

export type DotMapProps = DotMapOwnProps & Omit<PartProps<"figure">, "children" | "defaultValue">;

type Drawn = Pick<DotMapOwnProps, "density" | "dot"> &
  Required<{ [K in "points" | "links" | "highlight" | "area"]: NonNullable<DotMapOwnProps[K]> }>;

const slot = "dot-map";
const width = 1000;
/** The most a map is high, in rem. */
const heights = { sm: 10, md: 16, lg: 24 } as const;
/** From one point to the next at least: a point's size where the map is as large as it gets. */
const LEAST = 22;
const none: readonly never[] = [];

/** What there is to draw, worked out again only when it changes: an area is often a new list with the same numbers. */
function useDrawing({ points, links, area, highlight, density, dot }: Drawn) {
  const areaKey = JSON.stringify(area);
  const nearKey = JSON.stringify(highlight);
  const view = useMemo(
    () => projection().fit(JSON.parse(areaKey) as GeoArea, { width }),
    [areaKey],
  );
  const dots = useMemo(
    () => dotsPath(view, { density, dot, near: JSON.parse(nearKey) as LandDotsNear[] }),
    [view, density, dot, nearKey],
  );
  return useMemo(() => {
    const spread = spreadPlaces(points, view, LEAST);
    const placed = points.map((point, i) => ({ point, at: spread[i] ?? null }));
    const marks = placed
      .flatMap(({ point, at }) => (at ? [{ ...point, ...at }] : []))
      .sort((a, b) => a.x - b.x || a.y - b.y);
    const find = (id: string) => placed.find(({ point }) => point.id === id);
    const lines = links.flatMap(({ from, to }) => {
      const [a, b] = [find(from), find(to)];
      if (!a || !b) return [];
      return [{ from, to, arcs: mapArcs(view, a.point, b.point, { from: a.at, to: b.at }) }];
    });
    return { view, dots, marks, lines };
  }, [points, links, view, dots]);
}

/** A quiet world of dots with places marked on it and arcs between them. It loads no map from anywhere. */
export const DotMap = forwardRef<HTMLElement, DotMapProps>(function DotMap(
  {
    points = none,
    links = none,
    area = "world",
    highlight = none,
    density,
    dot,
    pulse = "none",
    value,
    defaultValue,
    onValueChange,
    label: givenLabel,
    decorative = givenLabel === undefined && points.length === 0,
    indexLabel = "Place",
    summaryLabel = "{count} places, from {first} in the west to {last} in the east.",
    noteLabel = "Note",
    linksLabel = "Links to",
    actionText = (name, picked) => `${picked ? "Deselect" : "Select"} ${name}`,
    hintLabel = "Point at a place to select it",
    size = "md",
    className,
    style,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const { view, dots, marks, lines } = useDrawing({ points, links, area, highlight, density, dot });
  const height = round(view.height);
  const label = givenLabel ?? "Map";
  const places = useMemo(
    () => marks.map(({ x, y }) => ({ x: (x / width) * 100, y: (y / height) * 100 })),
    [marks, height],
  );
  const step = useMemo(() => mapStep(places, { aspect: width / height }), [places, height]);

  /** Where a point's arcs lead. An id that nobody has is said as it is. */
  const linksOf = (id: string) =>
    links
      .filter(({ from }) => from === id)
      .map(({ to }) => points.find((point) => point.id === to)?.name ?? to)
      .join(", ");
  const textOf = ({ id, name, note }: DotMapPoint) => {
    const to = linksOf(id);
    return [name, note, to && `${linksLabel} ${to}`].filter(Boolean).join(", ");
  };

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  // A value alone shows which one is picked, and leaves picking to something else on the page.
  const canPick =
    onValueChange !== undefined || (value === undefined && defaultValue !== undefined);
  const pickedAt = marks.findIndex(({ id }) => id === picked);
  const pick = (at: number) => setPicked(at === pickedAt ? null : (marks[at]?.id ?? null));

  const plotRef = useRef<HTMLDivElement>(null);
  const cursor = useChartCursor({
    items: marks.map(({ id }) => id),
    plotRef,
    start: Math.max(0, pickedAt),
    locate: (pointer) => nearestPoint(pointer, places),
    step,
    textAt: (at) => (marks[at] ? textOf(marks[at]) : ""),
    onPick: canPick ? pick : undefined,
  });
  const active = cursor.active === null ? undefined : marks[cursor.active];
  const at = cursor.active === null ? undefined : places[cursor.active];
  const lastAt = cursor.index ?? pickedAt;
  const last = marks[lastAt];

  const [first, ...others] = marks;
  const summary =
    first &&
    (others.length > 0
      ? fillTemplate(summaryLabel, {
          count: marks.length,
          first: first.name,
          last: others.at(-1)?.name ?? "",
        })
      : textOf(first));
  // West to east, and then what lies outside of the map.
  const drawn = new Set(marks.map(({ id }) => id));
  const listed = [...marks, ...points.filter(({ id }) => !drawn.has(id))];
  const [notes, joined] = [listed.some(({ note }) => note), links.length > 0];

  const drawing = (
    <DotMapDrawing
      width={width}
      height={height}
      dots={dots}
      marks={marks}
      lines={lines}
      size={size}
      active={active?.id}
      picked={picked}
      pulse={pulse === "selected"}
    />
  );
  const aspect = `${width} / ${height}`;
  // A map with a name that only colours some land has something to show.
  const empty = !decorative && points.length === 0 && highlight.length === 0;
  return (
    <ChartFigure
      {...props}
      {...(decorative && {
        "aria-hidden": true,
        "data-decorative": "",
        description: undefined,
        showLabel: false,
        summary: false,
      })}
      ref={ref}
      slot={slot}
      label={decorative ? "" : label}
      classes="w-full max-w-(--glowyx-dot-map-width) data-decorative:pointer-events-none"
      className={className}
      style={
        {
          "--glowyx-dot-map-width": `${round((heights[size] * width) / height)}rem`,
          // What stands in for the map while it loads is as large, so nothing below it jumps.
          aspectRatio: empty ? aspect : undefined,
          ...style,
        } as CSSProperties
      }
      empty={empty}
      summaryText={summary}
      table={
        listed.length > 0 && !decorative
          ? {
              head: [indexLabel, ...(notes ? [noteLabel] : []), ...(joined ? [linksLabel] : [])],
              rows: listed.map(({ id, name, note = "" }) => ({
                header: name,
                cells: [...(notes ? [note] : []), ...(joined ? [linksOf(id)] : [])],
              })),
            }
          : undefined
      }
    >
      {marks.length > 0 && !decorative ? (
        <ChartFigurePlot
          slot={slot}
          label={label}
          cursor={cursor}
          plotRef={plotRef}
          aspect={aspect}
        >
          {drawing}
          {active && at ? (
            <ChartTooltip
              x={at.x}
              y={at.y}
              title={active.name}
              rows={linksOf(active.id) ? [{ label: linksLabel, value: linksOf(active.id) }] : none}
              note={active.note}
            />
          ) : null}
        </ChartFigurePlot>
      ) : (
        <div data-slot={`${slot}-plot`} className="relative" style={{ aspectRatio: aspect }}>
          {drawing}
        </div>
      )}
      {canPick && marks.length > 0 && !decorative ? (
        <MarkAction
          slot={`${slot}-action`}
          text={last?.name ?? hintLabel}
          actionLabel={last && actionText(last.name, last.id === picked)}
          onAction={last && (() => pick(lastAt))}
        />
      ) : null}
    </ChartFigure>
  );
});
