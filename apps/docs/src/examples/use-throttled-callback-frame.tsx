"use client";

import { useThrottledCallback } from "glowyx-ui";
import { useRef } from "react";

export default function UseThrottledCallbackFrame() {
  const box = useRef<HTMLDivElement>(null);

  // Reading the box makes the browser lay out the page: once for each frame is enough.
  const follow = useThrottledCallback((x: number, y: number) => {
    const area = box.current?.getBoundingClientRect();
    if (!area) return;
    box.current?.style.setProperty("--x", `${x - area.left}px`);
    box.current?.style.setProperty("--y", `${y - area.top}px`);
  }, "frame");

  return (
    <div
      ref={box}
      onPointerMove={(event) => follow(event.clientX, event.clientY)}
      className="relative isolate flex h-48 w-full max-w-md items-center justify-center overflow-hidden rounded-lg border border-border"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle 8rem at var(--x, 50%) var(--y, 50%), color-mix(in oklab, var(--primary) 35%, transparent), transparent)",
        }}
      />
      <p className="px-6 text-center text-sm">Move the pointer over this box.</p>
    </div>
  );
}
