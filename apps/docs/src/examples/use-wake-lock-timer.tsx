"use client";

import { Button, useDeadline, useWakeLock } from "glowyx-ui";
import { useState } from "react";

const steep = 3 * 60_000;

export default function UseWakeLockTimer() {
  const [end, setEnd] = useState<number | null>(null);
  const { remaining, expired } = useDeadline(end);
  const running = end !== null && !expired;
  // Only for the length of what was started: afterwards the screen may sleep again.
  const { active } = useWakeLock(running);

  const seconds = Math.ceil((remaining ?? steep) / 1000);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
      <p role="timer" aria-label="Green tea" className="font-semibold text-4xl tabular-nums">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </p>
      <p role="status" className="text-muted-foreground text-sm">
        {expired ? "Your tea is ready." : "Green tea steeps for three minutes."}
        {active && " The screen stays on until then."}
      </p>
      <Button
        variant={running ? "outline" : "default"}
        onClick={() => setEnd(running ? null : Date.now() + steep)}
      >
        {running ? "Stop" : "Start the timer"}
      </Button>
    </div>
  );
}
