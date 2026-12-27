"use client";

import { Button, useSpring } from "glowyx-ui";
import { useRef, useState } from "react";

const middle = { x: 50, y: 50 };

export default function UseSpringPointer() {
  const dot = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState(middle);

  // Physical sides: left-1/2. The place of a pointer is counted from the left in every language.
  // Each number goes straight into the style: only a new place renders, not the way to it.
  const move = (name: "left" | "top") => (value: number) => {
    if (dot.current) dot.current.style[name] = `${value}%`;
  };
  useSpring(place.x, { rate: 12, damping: 0.5, onFrame: move("left") });
  useSpring(place.y, { rate: 12, damping: 0.5, onFrame: move("top") });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <div
        className="relative h-48 w-full overflow-hidden rounded-lg border border-border bg-muted"
        onPointerDown={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setPlace({
            x: ((event.clientX - box.left) / box.width) * 100,
            y: ((event.clientY - box.top) / box.height) * 100,
          });
        }}
      >
        <span
          ref={dot}
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 size-8 -translate-1/2 rounded-full bg-primary forced-colors:bg-[Highlight]"
        />
      </div>
      <Button variant="outline" size="sm" onClick={() => setPlace(middle)}>
        Back to the middle
      </Button>
      <p className="text-muted-foreground text-sm">
        Press anywhere in the box, also while the ball is still on its way.
      </p>
    </div>
  );
}
