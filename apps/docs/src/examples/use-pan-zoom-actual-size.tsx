"use client";

import { Badge, Button, usePanZoom } from "glowyx-ui";
import { useState } from "react";

const steps = [
  { title: "Order comes in", who: "Shop", x: 40, y: 150 },
  { title: "Check the stock", who: "Warehouse", x: 340, y: 150 },
  { title: "Pack and send", who: "Warehouse", x: 640, y: 40 },
  { title: "Tell the customer", who: "Service", x: 640, y: 260 },
];

export default function UsePanZoomActualSize() {
  const [open, setOpen] = useState("");
  const { frameRef, frameProps, contentRef, contentProps, fit, zoomTo } = usePanZoom({
    content: { width: 880, height: 400 },
    actualSize: true,
    minZoom: 0.25,
    maxZoom: 2,
    defaultView: { x: 0.33, y: 0.5, zoom: 1 },
  });

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      {/* biome-ignore lint/a11y/useSemanticElements: it holds a diagram, not the fields of a form. */}
      <div
        ref={frameRef}
        {...frameProps}
        role="group"
        aria-label="The way of an order"
        className="h-80 w-full rounded-xl border border-border bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <div ref={contentRef} {...contentProps}>
          <svg aria-hidden="true" viewBox="0 0 880 400" className="absolute inset-0 size-full">
            <path
              d="M240 200H340M540 200C600 200 580 90 640 90M540 200C600 200 580 310 640 310"
              className="fill-none stroke-2 stroke-input"
            />
          </svg>
          {steps.map(({ title, who, x, y }) => (
            <div
              key={title}
              className="absolute w-[200px] rounded-lg border border-border bg-card p-3 text-card-foreground"
              style={{ left: x, top: y }}
            >
              <p className="font-medium text-sm">{title}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between">
                <Badge variant="secondary">{who}</Badge>
                <Button variant="ghost" size="sm" onClick={() => setOpen(title)}>
                  Open
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={fit}>
          Show all of it
        </Button>
        <Button variant="outline" size="sm" onClick={() => zoomTo(1)}>
          Actual size
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {open && `Opened: ${open}`}
        </p>
      </div>
    </div>
  );
}
