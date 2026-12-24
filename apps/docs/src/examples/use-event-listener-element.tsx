"use client";

import { Button, useEventListener } from "glowyx-ui";
import { useRef, useState } from "react";

const within = (zoom: number) => Math.min(3, Math.max(0.5, zoom));

export default function UseEventListenerElement() {
  const plan = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  // Ctrl and the wheel, or two fingers on a touchpad. React's onWheel can't keep the browser from
  // zooming the whole page.
  useEventListener(
    "wheel",
    (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoom((now) => within(now * Math.exp(-event.deltaY / 300)));
    },
    { target: plan, passive: false },
  );

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div
        ref={plan}
        className="grid h-48 place-items-center overflow-hidden rounded-lg border border-border bg-muted"
      >
        <svg
          viewBox="0 0 120 80"
          role="img"
          aria-label="Plan of a flat: a large room, a kitchen and a bath"
          className="w-40 fill-background stroke-2 stroke-foreground"
          style={{ transform: `scale(${zoom})` }}
        >
          <path d="M2 2h116v76H2zM72 2v28m0 12v36M72 42h46" />
        </svg>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setZoom(within(zoom / 1.25))}>
          Zoom out
        </Button>
        <Button size="sm" variant="outline" onClick={() => setZoom(within(zoom * 1.25))}>
          Zoom in
        </Button>
        <span className="ms-auto text-muted-foreground text-sm tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
      </div>
    </div>
  );
}
