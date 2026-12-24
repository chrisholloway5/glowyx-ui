"use client";

import { usePointerDrag } from "glowyx-ui";
import { useRef, useState } from "react";

const start = { x: 0.68, y: 0.34 };

export default function UsePointerDragBasic() {
  const [point, setPoint] = useState(start);
  const before = useRef(point);
  const across = useRef<HTMLInputElement>(null);

  const dragProps = usePointerDrag({
    onStart: () => {
      before.current = point;
      // Whoever begins with the mouse can go on with the arrow keys.
      across.current?.focus({ preventScroll: true });
    },
    onMove: ({ x, y }) => setPoint({ x, y }),
    onEnd: ({ canceled }) => {
      if (canceled) setPoint(before.current);
    },
  });

  const percent = (value: number) => Math.round(value * 100);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <p className="font-medium text-sm">What has to stay in the picture when it is cropped</p>
      <div
        {...dragProps}
        // A picture isn't mirrored from right to left, so its places aren't either.
        dir="ltr"
        className="relative aspect-3/2 cursor-crosshair overflow-hidden rounded-lg has-focus-visible:outline-hidden has-focus-visible:ring-[3px] has-focus-visible:ring-ring"
      >
        <svg
          viewBox="0 0 300 200"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="size-full"
        >
          <rect width="300" height="200" className="fill-chart-1/25" />
          <circle cx="204" cy="68" r="22" className="fill-amber-400" />
          <path d="M0 140 70 80l60 50 50-30 120 60v40H0Z" className="fill-chart-1/50" />
          <path d="M0 165q80-30 160 0t140-10v45H0Z" className="fill-chart-1" />
        </svg>
        <span
          aria-hidden="true"
          className="-translate-x-1/2 -translate-y-1/2 pointer-events-none absolute size-9 rounded-full border-2 border-white shadow-[0_0_0_2px_black]"
          style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
        />
        <input
          ref={across}
          type="range"
          aria-label="Focal point, from the left"
          className="sr-only"
          value={percent(point.x)}
          onChange={(event) => setPoint({ ...point, x: event.target.valueAsNumber / 100 })}
        />
        {/* Counted from below, so that the up arrow goes up. */}
        <input
          type="range"
          aria-label="Focal point, height"
          className="sr-only"
          value={percent(1 - point.y)}
          onChange={(event) => setPoint({ ...point, y: 1 - event.target.valueAsNumber / 100 })}
        />
      </div>
      <p className="text-muted-foreground text-sm tabular-nums">
        {percent(point.x)}% from the left, {percent(1 - point.y)}% high
      </p>
    </div>
  );
}
