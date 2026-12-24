"use client";

import { Button, PulseRing } from "glowyx-ui";
import { useState } from "react";

export default function PulseRingLiveDot() {
  const [live, setLive] = useState(true);

  return (
    <div className="flex w-full max-w-sm flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="text-sm">
        <p className="flex items-center gap-2.5 font-medium">
          <PulseRing active={live} repeat={3} rings={1} distance={7} color="var(--destructive)">
            <span
              className={`size-2.5 rounded-full forced-colors:bg-[CanvasText] ${live ? "bg-destructive" : "bg-muted-foreground"}`}
            />
          </PulseRing>
          {live ? "Live" : "Ended"}
        </p>
        <p className="text-muted-foreground">The town meeting, from the old hall</p>
      </div>
      <Button variant="outline" size="sm" onClick={() => setLive(!live)}>
        {live ? "End the stream" : "Go live"}
      </Button>
    </div>
  );
}
