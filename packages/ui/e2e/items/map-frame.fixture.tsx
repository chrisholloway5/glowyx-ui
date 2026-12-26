// Maps as a chart makes them, for map-frame.spec.ts: circles on the world's land, and areas of the caller's.
import { useMemo } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server.browser";
import { ChartFigure } from "../../src/components/charts/chart-figure.js";
import { ChartTooltip } from "../../src/components/charts/chart-tooltip.js";
import { MapFrame } from "../../src/components/charts/map-frame.js";
import { useMapFrame } from "../../src/hooks/use-map-frame.js";
import { type GeoFeatures, geoCenter, projection } from "../../src/lib/geo-projection.js";
import { dotsPath } from "../../src/lib/land-dots.js";
import { outlinePath } from "../../src/lib/world-outline.js";

const cities = [
  { id: "lima", name: "Lima", longitude: -77, latitude: -12, value: 310 },
  { id: "oslo", name: "Oslo", longitude: 10.7, latitude: 59.9, value: 120 },
  { id: "nairobi", name: "Nairobi", longitude: 36.8, latitude: -1.3, value: 540 },
  { id: "sydney", name: "Sydney", longitude: 151.2, latitude: -33.9, value: 260 },
];

export function World({ dots = false }: { dots?: boolean }) {
  const map = useMemo(() => projection().fit("world", { width: 1000 }), []);
  const marks = useMemo(
    () => cities.map((city) => ({ ...city, ...(map.project(city) ?? { x: 0, y: 0 }) })),
    [map],
  );
  const frame = useMapFrame({
    map,
    marks,
    textAt: (i) => `${marks[i]?.name}: ${marks[i]?.value}`,
    zoom: true,
  });
  const active = frame.active === null ? undefined : marks[frame.active];
  const land = useMemo(
    () => (dots ? dotsPath(map).land : { d: outlinePath(map, frame.detail) }),
    [map, dots, frame.detail],
  );
  const label = dots ? "Offices" : "Visitors by city";
  return (
    <ChartFigure slot="city-map" label={label} empty={false}>
      <MapFrame
        slot="city-map"
        label={label}
        frame={frame}
        land={<path {...land} />}
        tooltip={
          active ? (
            <ChartTooltip
              {...frame.place(active)}
              title={active.name}
              rows={[{ label: "Visitors", value: active.value }]}
            />
          ) : null
        }
      >
        {marks.map((mark, i) => {
          const { x, y } = frame.place(mark);
          return (
            <span
              key={mark.id}
              data-slot="city-map-mark"
              data-city={mark.name}
              data-active={frame.active === i ? "" : undefined}
              aria-hidden="true"
              className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary forced-colors:bg-[CanvasText]"
              style={{ left: `${x}%`, top: `${y}%` }}
            />
          );
        })}
      </MapFrame>
    </ChartFigure>
  );
}

const area = (id: string, west: number, south: number, east: number, north: number) => ({
  id,
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [west, south],
        [west, north],
        [east, north],
        [east, south],
        [west, south],
      ],
    ],
  },
});
const districts: GeoFeatures = {
  features: [
    area("North", 0, 50, 30, 60),
    area("West", 0, 35, 14, 50),
    area("East", 14, 35, 30, 50),
  ],
};

export function Districts() {
  const map = useMemo(() => projection().fit(districts, { width: 600, padding: 4 }), []);
  const marks = useMemo(
    () =>
      districts.features.map(({ id, geometry }, i) => ({
        ...(geoCenter(geometry, map) ?? { x: 0, y: 0 }),
        id: String(id),
        value: i,
      })),
    [map],
  );
  const frame = useMapFrame({ map, marks, textAt: (i) => marks[i]?.id ?? "" });
  return (
    <ChartFigure slot="district-map" label="Districts" empty={false} className="max-w-80">
      <MapFrame slot="district-map" label="Districts" frame={frame} features={districts} />
    </ChartFigure>
  );
}

function All() {
  return (
    <main style={{ display: "grid", gap: 24, maxWidth: 640, padding: 16 }}>
      <World />
      <World dots />
      <Districts />
    </main>
  );
}

const root = document.getElementById("root");
if (root) {
  root.innerHTML = renderToString(<All />);
  Object.assign(window, { takeOver: () => hydrateRoot(root, <All />) });
}
