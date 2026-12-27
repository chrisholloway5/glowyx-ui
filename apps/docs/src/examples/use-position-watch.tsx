"use client";

import { Button, type PositionStatus, usePosition } from "glowyx-ui";

const words: Record<PositionStatus, string> = {
  idle: "Press “Follow me”, and this keeps up as you walk.",
  asking: "Waiting for the first place…",
  known: "Your place is known.",
  refused: "You said no. You can allow it in the browser’s settings.",
  unavailable: "This device can’t tell where you are just now.",
  timeout: "No place was found in time. It goes on looking.",
};

export default function UsePositionWatch() {
  const { status, position, ask, stop } = usePosition({ watch: true, precise: true });

  return (
    <div className="w-full max-w-sm space-y-3">
      <div className="flex gap-2">
        <Button onClick={() => void ask()}>Follow me</Button>
        <Button variant="outline" onClick={stop}>
          Stop
        </Button>
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {words[status]}
      </p>
      {/* Not in the status: read aloud at every step, it would never stop. */}
      {position && (
        <p className="text-sm tabular-nums">
          {position.latitude.toFixed(4)}, {position.longitude.toFixed(4)}, within{" "}
          {Math.round(position.accuracy)} metres
        </p>
      )}
    </div>
  );
}
