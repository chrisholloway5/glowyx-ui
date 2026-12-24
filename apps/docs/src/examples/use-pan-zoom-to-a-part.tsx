"use client";

import { Button, usePanZoom } from "glowyx-ui";

/** The map's own size. */
const width = 1000;
const height = 600;

const places = [
  { name: "Tents by the lake", x: 60, y: 330, width: 260, height: 190 },
  { name: "Caravans", x: 390, y: 70, width: 260, height: 170 },
  { name: "Playground", x: 720, y: 90, width: 200, height: 160 },
  { name: "Showers and shop", x: 660, y: 370, width: 230, height: 150 },
];

export default function UsePanZoomToAPart() {
  const { frameRef, frameProps, contentRef, contentProps, showArea, fit } = usePanZoom({
    content: { width, height },
  });

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      {/* biome-ignore lint/a11y/useSemanticElements: it holds a map, not the fields of a form. */}
      <div
        ref={frameRef}
        {...frameProps}
        role="group"
        aria-label="Map of the campsite"
        className="aspect-5/3 w-full rounded-xl border border-border bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <svg
          ref={contentRef}
          {...contentProps}
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
          className="fill-none"
        >
          <path d="M0 560C120 500 240 580 380 540S560 600 600 600H0z" className="fill-info/25" />
          <path d="M0 285H1000M360 285V560M690 285V60" className="stroke-border" strokeWidth="22" />
          {places.map((place) => (
            <g key={place.name}>
              <rect
                x={place.x}
                y={place.y}
                width={place.width}
                height={place.height}
                rx="18"
                className="fill-card stroke-2 stroke-input"
              />
              <text
                x={place.x + place.width / 2}
                y={place.y + place.height / 2 + 7}
                textAnchor="middle"
                className="fill-foreground font-medium text-[22px]"
              >
                {place.name}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="flex flex-wrap gap-2">
        {places.map((place) => (
          <Button
            key={place.name}
            variant="outline"
            size="sm"
            onClick={() =>
              showArea({
                x: (place.x - 40) / width,
                y: (place.y - 40) / height,
                width: (place.width + 80) / width,
                height: (place.height + 80) / height,
              })
            }
          >
            {place.name}
          </Button>
        ))}
        <Button variant="ghost" size="sm" onClick={fit}>
          The whole site
        </Button>
      </div>
    </div>
  );
}
