"use client";

import { Timer, type TimerState } from "glowyx-ui";
import { useEffect, useState } from "react";

const key = "example-invoice-1042";

export default function TimerTracking() {
  const [state, setState] = useState<TimerState>();

  // Your server is the better place: then every tab and device shows the same.
  useEffect(() => {
    const kept = localStorage.getItem(key);
    if (kept) setState(JSON.parse(kept));
  }, []);

  return (
    <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
      <div>
        <p className="font-medium text-sm">Design the invoice</p>
        <p className="text-muted-foreground text-sm">Start it, then reload the page</p>
      </div>
      <Timer
        aria-label="Time on Design the invoice"
        variant="compact"
        startedAt={state?.startedAt}
        elapsed={state?.elapsed}
        onStateChange={(next) => {
          setState(next);
          localStorage.setItem(key, JSON.stringify(next));
        }}
      />
    </div>
  );
}
