"use client";

import { Button, usePageVisible } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function UsePageVisibleTimer() {
  const visible = usePageVisible();
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running || !visible) return;
    const timer = setInterval(() => setSeconds((count) => count + 1), 1000);
    return () => clearInterval(timer);
  }, [running, visible]);

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <p>
        <span className="font-semibold text-3xl tabular-nums">{seconds}</span> seconds of practice
      </p>
      <Button variant="outline" onClick={() => setRunning(!running)}>
        {running ? "Pause" : "Start"}
      </Button>
      <p className="text-muted-foreground text-sm">
        The time stands still while this tab is hidden.
      </p>
    </div>
  );
}
