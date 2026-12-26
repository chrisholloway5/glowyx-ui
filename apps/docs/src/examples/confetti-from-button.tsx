"use client";

import { Button, fireConfetti } from "glowyx-ui";
import { useState } from "react";

export default function ConfettiFromButton() {
  const [isDone, setIsDone] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3">
      <Button
        variant="outline"
        aria-pressed={isDone}
        onClick={(event) => {
          setIsDone(!isDone);
          if (!isDone) void fireConfetti({ from: event.currentTarget, count: 40, spread: 90 });
        }}
      >
        Goal reached
      </Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {isDone ? "10,000 steps, five days in a row." : null}
      </p>
    </div>
  );
}
