"use client";

import { Button, useDocumentTitle, useInterval } from "glowyx-ui";
import { useState } from "react";

const steep = 4 * 60;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function UseDocumentTitleTimer() {
  const [left, setLeft] = useState(steep);
  const [runs, setRuns] = useState(false);
  const isDone = left === 0;
  useInterval(() => setLeft((left) => Math.max(0, left - 1)), runs && !isDone ? 1000 : null);
  // null leaves the page's own title alone.
  useDocumentTitle(isDone ? "Tea is ready" : runs ? `${clock(left)} Tea` : null);

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4">
      <p className="font-semibold text-4xl tabular-nums">{clock(left)}</p>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {isDone && "Tea is ready"}
      </p>
      <Button
        onClick={() => {
          setRuns(!runs || isDone);
          if (isDone) setLeft(steep);
        }}
      >
        {isDone ? "Start again" : runs ? "Pause" : "Start the timer"}
      </Button>
    </div>
  );
}
