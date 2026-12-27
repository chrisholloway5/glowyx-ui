"use client";

import { Progress, ProgressLabel, ProgressValue } from "glowyx-ui";

const time = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function ProgressBuffer() {
  return (
    // The film has played for 48 of its 180 seconds, and 110 of them have arrived.
    <Progress
      value={48}
      buffer={110}
      max={180}
      size="sm"
      getAriaValueText={(_, value) => `${time(value ?? 0)} of ${time(180)}`}
      className="w-full max-w-sm"
    >
      <ProgressLabel>Harbour at dawn</ProgressLabel>
      <ProgressValue>{(_, value) => `${time(value ?? 0)} of ${time(180)}`}</ProgressValue>
    </Progress>
  );
}
