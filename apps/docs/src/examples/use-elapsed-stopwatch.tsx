"use client";

import { Button, formatElapsed, useElapsed } from "glowyx-ui";
import { useState } from "react";

interface Run {
  startedAt: number;
  endedAt?: number;
}

export default function UseElapsedStopwatch() {
  const [run, setRun] = useState<Run | null>(null);
  const ms = useElapsed(run?.startedAt, { endedAt: run?.endedAt });
  const isRunning = run !== null && run.endedAt === undefined;

  function press() {
    if (isRunning) setRun({ ...run, endedAt: Date.now() });
    else setRun({ startedAt: Date.now() });
  }

  return (
    <div className="flex w-full max-w-sm flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="font-medium text-sm">Weekly export</p>
        <p className="text-muted-foreground text-sm">
          {run === null ? "Not started" : isRunning ? "Running for " : "Done in "}
          {run === null ? null : (
            <span className="tabular-nums">{formatElapsed(ms, { locale: "en-US" })}</span>
          )}
        </p>
      </div>
      <Button variant="outline" onClick={press}>
        {isRunning ? "Stop" : "Start"}
      </Button>
    </div>
  );
}
