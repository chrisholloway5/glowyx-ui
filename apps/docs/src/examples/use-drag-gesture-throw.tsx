"use client";

import { Button, useDragGesture } from "glowyx-ui";
import { Move } from "lucide-react";
import { useRef, useState } from "react";

/** Clockwise, as the button goes through them. */
const corners = [
  { left: 0, top: 0 },
  { left: 1, top: 0 },
  { left: 1, top: 1 },
  { left: 0, top: 1 },
];

export default function UseDragGestureThrow() {
  const [corner, setCorner] = useState(2);
  const stage = useRef<HTMLDivElement>(null);
  const tile = useRef<HTMLDivElement>(null);
  const { left, top } = corners[corner] as (typeof corners)[number];

  const moveTo = (translate: string) => {
    if (tile.current) tile.current.style.translate = translate;
  };

  useDragGesture(tile, {
    axis: "both",
    onMove: ({ dx, dy }) => moveTo(`${dx}px ${dy}px`),
    onEnd: ({ dx, dy, vx, vy, canceled }) => {
      moveTo("");
      if (canceled || !stage.current || !tile.current) return;
      // The corner nearest to where the throw would carry it.
      const room = {
        x: stage.current.clientWidth - tile.current.offsetWidth,
        y: stage.current.clientHeight - tile.current.offsetHeight,
      };
      const right = left + (dx + vx / 5) / room.x > 0.5 ? 1 : 0;
      const low = top + (dy + vy / 5) / room.y > 0.5 ? 1 : 0;
      setCorner(corners.findIndex((one) => one.left === right && one.top === low));
    },
  });

  return (
    <div
      ref={stage}
      // Left and right are places on the screen here, in every reading direction.
      dir="ltr"
      className="relative h-64 w-full max-w-md overflow-hidden rounded-xl border border-border bg-muted"
    >
      <p className="grid size-full place-items-center text-muted-foreground text-sm">
        The slides are here
      </p>
      <div
        ref={tile}
        style={{
          left: `${left * 100}%`,
          top: `${top * 100}%`,
          transform: `translate(${left * -100}%, ${top * -100}%)`,
        }}
        className="absolute cursor-grab p-3 transition-[left,top,transform,translate] duration-300 ease-out data-dragging:cursor-grabbing data-dragging:transition-none motion-reduce:transition-none"
      >
        <div className="flex h-20 w-36 flex-col items-start justify-between rounded-lg border border-border bg-card p-2 shadow-md">
          <p className="px-1 text-sm">Ana’s camera</p>
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label="Move to the next corner"
            onClick={() => setCorner((corner + 1) % corners.length)}
          >
            <Move aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
