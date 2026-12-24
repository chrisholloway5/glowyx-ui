"use client";

import { Button, useFocusWithin, useInterval, useReducedMotion } from "glowyx-ui";
import { useRef, useState } from "react";

const tips = [
  "Water tomatoes in the morning, and only at the root.",
  "Sow radishes every two weeks, and you can pick them all summer.",
  "Leave a corner of the lawn uncut for the bees.",
];

export default function UseFocusWithinPause() {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const box = useRef<HTMLElement>(null);
  const within = useFocusWithin(box);
  const still = useReducedMotion();
  const next = () => setAt((now) => (now + 1) % tips.length);

  // Nobody is halfway through a tip, or on its button, when it goes away.
  const runs = playing && !still && !within && !hovered;
  useInterval(next, runs ? 5000 : null, { whenHidden: "pause" });

  return (
    <section
      ref={box}
      aria-label="Tips for the garden"
      className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border bg-card p-5 text-card-foreground"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <p className="min-h-12">{tips[at]}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={next}>
          Next tip
        </Button>
        {!still && (
          <Button variant="ghost" size="sm" onClick={() => setPlaying(!playing)}>
            {playing ? "Pause" : "Play"}
          </Button>
        )}
        <span className="ms-auto text-muted-foreground text-sm tabular-nums">
          {at + 1} of {tips.length}
        </span>
      </div>
    </section>
  );
}
