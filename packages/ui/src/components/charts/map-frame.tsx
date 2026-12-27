"use client";

import { type CSSProperties, type ReactNode, useMemo } from "react";
import type { MapFrameView } from "../../hooks/use-map-frame.js";
import { round } from "../../lib/chart-utils.js";
import { type GeoFeatures, geoPath } from "../../lib/geo-projection.js";
import { ChartFigurePlot } from "./chart-figure.js";
import { ZoomControls, type ZoomControlsText } from "./zoom-controls.js";

export interface MapFrameProps {
  /** What the data-slots begin with, the same as the ChartFigure's: "bubble-map". */
  slot: string;
  /** Names the slider and the buttons: the chart's own label. */
  label: string;
  /** What `useMapFrame` answers. */
  frame: MapFrameView;
  /** The land as the caller's shapes. */
  features?: GeoFeatures | undefined;
  /**
   * The land without them: a `path` of `outlinePath` or `dotsPath` in the map's units. The chart brings it, so that a page
   * loads only the land that it draws. It takes its colour from here.
   */
  land?: ReactNode | undefined;
  /** Marks in SVG, in the map's units: areas and lines. They grow with the map; `vector-effect` keeps their lines thin. */
  shapes?: ReactNode | undefined;
  /** Marks in HTML, each at its `frame.place`: circles, names, pictures. They keep their size. */
  children?: ReactNode | undefined;
  /** A ChartTooltip. Unlike marks it may reach over the map's edge. */
  tooltip?: ReactNode | undefined;
  /** The words of the zoom's buttons. */
  text?: Partial<ZoomControlsText> | undefined;
}

/**
 * The plot of a map: the land, the marks on it, the reader's slider, and with `zoom` the buttons. It stands in a
 * ChartFigure, as wide as that, and has the map's own shape from the start, so that nothing jumps when a page loads.
 */
export function MapFrame({
  slot,
  label,
  frame: { map, view, canZoom, maxZoom, detail, pan, cursor, plotRef },
  features,
  land,
  shapes,
  children,
  tooltip,
  text,
}: MapFrameProps) {
  const drawn = useMemo(
    () => (features?.features ?? []).map(({ geometry }) => geoPath(geometry, map, detail)).join(""),
    [features, map, detail],
  );
  const width = map.width / view.zoom;
  const height = map.height / view.zoom;
  const box = [view.x * map.width - width / 2, view.y * map.height - height / 2, width, height];
  return (
    <div data-slot={`${slot}-map`} className="@container relative isolate w-full min-w-0 shrink-0">
      <ChartFigurePlot
        slot={slot}
        label={label}
        cursor={cursor}
        plotRef={plotRef}
        aspect={`${round(map.width)} / ${round(map.height)}`}
      >
        <div
          data-slot={`${slot}-frame`}
          className="absolute inset-0 overflow-clip"
          {...(canZoom
            ? {
                ...pan.frameProps,
                ref: pan.frameRef,
                // The slider is the one stop for the keyboard, and has the keys.
                tabIndex: undefined,
                style: { ...pan.frameProps.style, position: "absolute" } as CSSProperties,
              }
            : {})}
        >
          {/* What shows is chosen by the box and not by a scale around it: lines stay as thin and as sharp. */}
          <svg
            data-slot={`${slot}-land`}
            aria-hidden="true"
            viewBox={box.map(round).join(" ")}
            className="pointer-events-none absolute inset-0 block size-full"
          >
            <g
              data-slot={`${slot}-ground`}
              className="fill-muted text-muted-foreground/35 forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText] forced-colors:text-[GrayText] forced-colors:[&>path:not([stroke])]:[vector-effect:non-scaling-stroke]"
            >
              {drawn ? (
                <path
                  data-slot={`${slot}-features`}
                  d={drawn}
                  className="stroke-card forced-colors:stroke-[CanvasText]"
                  fillRule="evenodd"
                  strokeWidth={0.75}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ) : (
                land
              )}
            </g>
            {shapes}
          </svg>
          {children}
        </div>
        {tooltip}
      </ChartFigurePlot>
      {canZoom ? (
        <ZoomControls
          label={label}
          view={view}
          zoomBy={pan.zoomBy}
          fit={pan.fit}
          panBy={pan.panBy}
          maxZoom={maxZoom}
          placement="auto"
          text={text}
        />
      ) : null}
    </div>
  );
}
