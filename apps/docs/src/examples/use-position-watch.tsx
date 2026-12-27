"use client";

import { Button, usePosition } from "glowyx-ui";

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
        {status === "known" && position
          ? `Following: ${position.latitude.toFixed(4)}, ${position.longitude.toFixed(4)}, within ${Math.round(position.accuracy)} metres.`
          : status === "asking"
            ? "Waiting for the first place…"
            : "Press “Follow me”, and this keeps up as you walk."}
      </p>
    </div>
  );
}
