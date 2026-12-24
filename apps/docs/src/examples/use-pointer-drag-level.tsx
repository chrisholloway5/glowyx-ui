"use client";

import { usePointerDrag } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UsePointerDragLevel() {
  const [level, setLevel] = useState(60);
  const [saved, setSaved] = useState(60);
  const range = useRef<HTMLInputElement>(null);

  // y runs downwards, brightness upwards.
  const levelAt = (y: number) => Math.round((1 - y) * 100);
  const dragProps = usePointerDrag({
    axis: "y",
    onStart: () => range.current?.focus({ preventScroll: true }),
    onMove: ({ y }) => setLevel(levelAt(y)),
    onEnd: ({ y, canceled }) => (canceled ? setLevel(saved) : setSaved(levelAt(y))),
  });

  return (
    <div className="flex items-end gap-4">
      <div
        {...dragProps}
        className="group relative h-44 w-16 cursor-ns-resize overflow-hidden rounded-2xl border border-input bg-muted has-focus-visible:outline-hidden has-focus-visible:ring-[3px] has-focus-visible:ring-ring"
      >
        <div
          className="absolute inset-x-0 bottom-0 bg-primary transition-[height] group-data-dragging:transition-none motion-reduce:transition-none forced-colors:bg-[Highlight]"
          style={{ height: `${level}%` }}
        />
        <input
          ref={range}
          type="range"
          aria-label="Brightness of the desk lamp"
          className="sr-only"
          value={level}
          onChange={(event) => {
            setLevel(event.target.valueAsNumber);
            setSaved(event.target.valueAsNumber);
          }}
        />
      </div>
      <div className="text-sm">
        <p className="font-medium">Desk lamp</p>
        <p className="tabular-nums">{level}%</p>
        <p className="text-muted-foreground tabular-nums">Saved at {saved}%</p>
      </div>
    </div>
  );
}
