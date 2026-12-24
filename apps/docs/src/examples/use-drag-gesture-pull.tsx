"use client";

import { useDragGesture } from "glowyx-ui";
import { useRef, useState } from "react";

const closed = 0;
const open = 132;

export default function UseDragGesturePull() {
  const [isOpen, setOpen] = useState(false);
  const handle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const rest = isOpen ? open : closed;

  useDragGesture(handle, {
    axis: "y",
    onStart: () => panel.current?.setAttribute("data-pulled", ""),
    onMove: ({ dy }) => {
      const height = Math.min(open, Math.max(closed, rest + dy));
      if (panel.current) panel.current.style.height = `${height}px`;
    },
    onEnd: ({ dy, vy, canceled }) => {
      panel.current?.removeAttribute("data-pulled");
      if (panel.current) panel.current.style.height = `${rest}px`;
      // A flick decides by its direction, a slow pull by where it ends.
      if (!canceled) setOpen(rest + dy + vy / 5 > open / 2);
    },
  });

  return (
    <div className="w-full max-w-sm overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex justify-between gap-4 px-5 pt-5">
        <p className="font-medium">Tuesday</p>
        <p className="text-muted-foreground tabular-nums">17 °C, light rain</p>
      </div>
      <div
        ref={panel}
        id="tuesday-hours"
        style={{ height: rest }}
        className="overflow-hidden transition-[height] duration-200 data-pulled:transition-none motion-reduce:transition-none"
      >
        <ul aria-hidden={!isOpen} className="grid gap-1 px-5 pt-4 text-sm tabular-nums">
          <li className="flex justify-between">
            09:00 <span>13 °C, cloudy</span>
          </li>
          <li className="flex justify-between">
            12:00 <span>16 °C, light rain</span>
          </li>
          <li className="flex justify-between">
            15:00 <span>17 °C, light rain</span>
          </li>
          <li className="flex justify-between">
            18:00 <span>15 °C, clear</span>
          </li>
        </ul>
      </div>
      <button
        ref={handle}
        type="button"
        aria-expanded={isOpen}
        aria-controls="tuesday-hours"
        onClick={() => setOpen(!isOpen)}
        className="flex h-11 w-full cursor-ns-resize flex-col items-center justify-center gap-1 text-muted-foreground text-xs focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
      >
        <span
          aria-hidden="true"
          className="h-1 w-9 rounded-full bg-input forced-colors:bg-[ButtonText]"
        />
        {isOpen ? "Less" : "Hour by hour"}
      </button>
    </div>
  );
}
