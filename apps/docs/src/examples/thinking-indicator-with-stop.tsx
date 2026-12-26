"use client";

import { Button, ThinkingIndicator } from "glowyx-ui";
import { useState } from "react";

// Stands in for your server, which takes a moment to stop.
const stopWork = () => new Promise<void>((resolve) => setTimeout(resolve, 800));

export default function ThinkingIndicatorWithStop() {
  // It has been at work for twelve seconds.
  const [startedAt, setStartedAt] = useState<number | null>(() => Date.now() - 12_000);
  return (
    <div className="flex min-h-12 w-full max-w-md items-center">
      {startedAt === null ? (
        <p className="flex items-center gap-2 text-muted-foreground text-sm">
          You stopped it.
          <Button variant="ghost" size="sm" onClick={() => setStartedAt(Date.now())}>
            Start again
          </Button>
        </p>
      ) : (
        <ThinkingIndicator
          label="Going through 1,200 reviews"
          startedAt={startedAt}
          onStop={async () => {
            await stopWork();
            setStartedAt(null);
          }}
        />
      )}
    </div>
  );
}
