"use client";

import { Beams, Button } from "glowyx-ui";
import { useState } from "react";

export default function BeamsHero() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative isolate flex min-h-96 w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-lg px-6 text-center">
      <Beams paused={paused} />
      <p className="max-w-md font-extrabold font-stretch-expanded text-3xl tracking-tight">
        Step into the light
      </p>
      <p className="max-w-md text-muted-foreground">
        Three beams swing slowly across the section, and your words stay readable under all of them.
      </p>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
