"use client";

import { Button, CircularProgress, CircularProgressLabel, CircularProgressValue } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function CircularProgressUnknownLength() {
  const [seconds, setSeconds] = useState(-1);
  const running = seconds >= 0 && seconds < 7;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setSeconds(seconds + 1), 1000);
    return () => clearTimeout(timer);
  }, [running, seconds]);

  // Nobody knows how much there is until the server has counted it.
  const value = seconds < 2 ? null : (seconds - 2) * 20;
  return (
    <div className="flex flex-col items-center gap-5">
      <CircularProgress value={value} size="lg" status={seconds === 7 ? "complete" : "running"}>
        <CircularProgressValue />
        <CircularProgressLabel>
          {value === null ? "Counting your files" : "Copying your files"}
        </CircularProgressLabel>
      </CircularProgress>
      <Button size="sm" variant="outline" onClick={() => setSeconds(0)}>
        {seconds < 0 ? "Start" : "Start again"}
      </Button>
    </div>
  );
}
