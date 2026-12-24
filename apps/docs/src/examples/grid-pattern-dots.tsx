"use client";

import { Button, GridPattern } from "glowyx-ui";
import { useState } from "react";

export default function GridPatternDots() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative isolate flex min-h-96 w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-lg px-6 text-center">
      <GridPattern paused={paused} />
      <p className="max-w-md font-extrabold font-stretch-expanded text-3xl tracking-tight">
        Every idea starts on a blank sheet
      </p>
      <p className="max-w-md text-muted-foreground">
        Ours is lit from behind. The dots stay quiet where you read.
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
