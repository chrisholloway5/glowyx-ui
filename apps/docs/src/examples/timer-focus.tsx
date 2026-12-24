"use client";

import { Button, Timer, TimerDisplay, TimerReset, TimerStart } from "glowyx-ui";
import { useState } from "react";

export default function TimerFocus() {
  const [minutes, setMinutes] = useState(25);
  const [rounds, setRounds] = useState(0);
  return (
    <div className="flex flex-col items-center gap-4">
      <Timer
        aria-label="Focus time"
        variant="ring"
        mode="down"
        duration={minutes * 60}
        onEnd={() => setRounds(rounds + 1)}
      >
        <TimerDisplay />
        <div className="flex flex-wrap justify-center gap-2">
          <TimerStart />
          <Button variant="ghost" onClick={() => setMinutes(minutes + 5)}>
            5 more minutes
          </Button>
          <TimerReset />
        </div>
      </Timer>
      <p className="text-muted-foreground text-sm">
        {rounds === 0 ? "No round finished yet" : `Rounds finished: ${rounds}`}
      </p>
    </div>
  );
}
