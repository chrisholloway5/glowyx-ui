"use client";

import { Button, useDeadline } from "glowyx-ui";
import { useState } from "react";

export default function UseDeadlineBasic() {
  const [deadline, setDeadline] = useState<number | null>(null);
  const { remaining, expired, paused, pause, resume } = useDeadline(deadline);
  const running = remaining !== null && !expired;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
      <p role="timer" className="font-semibold text-4xl tabular-nums">
        {(remaining ?? 10_000) / 1000} s
      </p>
      <p role="status" className="text-muted-foreground text-sm">
        {expired ? "The seats are free again." : "We hold two seats for you while you decide."}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => setDeadline(Date.now() + 10_000)}>
          {deadline === null ? "Hold the seats" : "Start again"}
        </Button>
        <Button
          variant="outline"
          focusableWhenDisabled
          disabled={!running}
          onClick={paused ? resume : pause}
        >
          {paused ? "Resume" : "Pause"}
        </Button>
      </div>
    </div>
  );
}
