"use client";

import { Button } from "glowyx-ui";
import { Pause, Play } from "lucide-react";
import { setMotionPaused, useMotionPaused } from "../motion";

/** In the header: stops what moves by itself on the whole site, and lets it go on. */
export function MotionToggle() {
  const paused = useMotionPaused();
  const Sign = paused ? Play : Pause;
  return (
    <Button
      variant="ghost"
      // With less motion asked for in the system nothing moves, and there is nothing to pause.
      className="motion-reduce:hidden max-xl:size-10 max-xl:p-0"
      data-needs-script=""
      onClick={() => setMotionPaused(!paused)}
    >
      <Sign aria-hidden="true" />
      <span className="max-xl:sr-only">{paused ? "Play motion" : "Pause motion"}</span>
    </Button>
  );
}
