"use client";

import { Button, ButtonGroup, usePanZoom } from "glowyx-ui";
import { MinusIcon, PlusIcon, ScanIcon } from "lucide-react";

const rooms = [
  { name: "Kitchen", size: "14 m²", x: 40, y: 40, width: 250, height: 190 },
  { name: "Living room", size: "28 m²", x: 290, y: 40, width: 470, height: 230 },
  { name: "Bathroom", size: "6 m²", x: 40, y: 230, width: 250, height: 90 },
  { name: "Bedroom", size: "14 m²", x: 40, y: 320, width: 250, height: 140 },
  { name: "Hall", size: "9 m²", x: 290, y: 270, width: 190, height: 190 },
  { name: "Study", size: "12 m²", x: 480, y: 270, width: 280, height: 190 },
];

export default function UsePanZoomBasic() {
  const { view, frameRef, frameProps, contentRef, contentProps, zoomBy, fit } = usePanZoom({
    content: { width: 800, height: 500 },
  });

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      {/* biome-ignore lint/a11y/useSemanticElements: it holds a drawing, not the fields of a form. */}
      <div
        ref={frameRef}
        {...frameProps}
        role="group"
        aria-label="Plan of the flat. Arrow keys move it, plus and minus zoom, 0 shows all of it."
        className="aspect-8/5 w-full rounded-xl border border-border bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <svg ref={contentRef} {...contentProps} viewBox="0 0 800 500" role="img" aria-label="Plan">
          {rooms.map(({ name, size, x, y, width, height }) => (
            <g key={name} direction="ltr" className="fill-foreground text-[20px]">
              <rect {...{ x, y, width, height }} className="fill-card stroke-4 stroke-foreground" />
              <text x={x + 18} y={y + 36} className="font-medium">
                {name}
              </text>
              <text x={x + 18} y={y + 60} className="fill-muted-foreground text-[15px]">
                {size}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm tabular-nums">
          {Math.round(view.zoom * 100)} percent
        </p>
        <ButtonGroup aria-label="Zoom">
          <Button variant="outline" size="icon" aria-label="Zoom out" onClick={() => zoomBy(0.5)}>
            <MinusIcon />
          </Button>
          <Button variant="outline" size="icon" aria-label="Zoom in" onClick={() => zoomBy(2)}>
            <PlusIcon />
          </Button>
          <Button variant="outline" size="icon" aria-label="Show all of it" onClick={fit}>
            <ScanIcon />
          </Button>
        </ButtonGroup>
      </div>
    </div>
  );
}
