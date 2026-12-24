"use client";

import { Slider, SliderLabel, SliderValue, useElementSize } from "glowyx-ui";
import { useRef, useState } from "react";

/** The lamps stand about this far apart, in px, however wide the street is. */
const APART = 56;

export default function UseElementSizeBasic() {
  const [width, setWidth] = useState(100);
  const box = useRef<HTMLDivElement>(null);
  const size = useElementSize(box, { box: "content-box" });
  const lamps = size ? Math.max(2, Math.round(size.width / APART) + 1) : 0;

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Slider value={width} onValueChange={setWidth} min={40}>
        <SliderLabel>Width of the street</SliderLabel>
        <SliderValue />
      </Slider>
      <div
        ref={box}
        className="h-32 rounded-lg border border-border bg-card px-6 py-4"
        style={{ width: `${width}%` }}
      >
        {size && (
          <svg
            role="img"
            aria-label={`${lamps} lamps along a street`}
            width={size.width}
            height={size.height}
            className="overflow-visible text-primary"
          >
            <line
              x2={size.width}
              y1={size.height}
              y2={size.height}
              className="stroke-muted-foreground"
            />
            {Array.from({ length: lamps }, (_, i) => (
              <g
                // biome-ignore lint/suspicious/noArrayIndexKey: the lamps are all alike.
                key={i}
                transform={`translate(${(i * size.width) / (lamps - 1)} ${size.height})`}
              >
                <line y2={-54} className="stroke-muted-foreground" />
                <circle cy={-60} r={6} fill="currentColor" />
                <circle cy={-60} r={14} fill="currentColor" opacity={0.15} />
              </g>
            ))}
          </svg>
        )}
      </div>
      <p dir="ltr" className="font-mono text-muted-foreground text-xs rtl:text-end">
        {size ? `${size.width} × ${size.height} px` : "Measuring"}
      </p>
    </div>
  );
}
