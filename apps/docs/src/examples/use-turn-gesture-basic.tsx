"use client";

import { Button, useTurnGesture } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UseTurnGestureBasic() {
  const [angle, setAngle] = useState(0);
  const from = useRef(0);
  const { turnProps } = useTurnGesture({
    onStart: () => {
      from.current = angle;
    },
    onTurn: ({ turned }) => setAngle(from.current + turned),
    onEnd: ({ canceled }) => {
      if (canceled) setAngle(from.current);
    },
  });

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        {...turnProps}
        role="img"
        aria-label="A plan"
        className="grid size-40 cursor-grab place-items-center rounded-full border border-border bg-muted active:cursor-grabbing"
      >
        <div
          className="grid h-24 w-16 place-items-start rounded-md border border-border bg-card p-2 font-medium text-card-foreground text-sm"
          style={{ rotate: `${angle}deg` }}
        >
          Plan
        </div>
      </div>
      <p role="status" className="text-muted-foreground text-sm tabular-nums">
        Turned by {Math.round(angle) % 360}°
      </p>
      {/* Left stays on the left, also where the writing begins on the right. */}
      <div dir="ltr" className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setAngle(angle - 15)}>
          15° left
        </Button>
        <Button variant="outline" size="sm" onClick={() => setAngle(angle + 15)}>
          15° right
        </Button>
      </div>
    </div>
  );
}
