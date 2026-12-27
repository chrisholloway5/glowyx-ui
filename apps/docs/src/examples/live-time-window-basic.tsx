"use client";

import { LiveTimeWindow, type TimeWindow, useTimeWindow } from "glowyx-ui";
import { useState } from "react";

export default function LiveTimeWindowBasic() {
  const [range, setRange] = useState<TimeWindow>({ last: 900 });
  const { from, to } = useTimeWindow(range);
  const minutes = Math.round((to - from) / 60_000);

  return (
    <div className="flex flex-col items-center gap-3">
      <LiveTimeWindow value={range} onValueChange={setRange} locale="en-US" />
      <p className="m-0 text-muted-foreground text-sm">Your chart shows {minutes} minutes.</p>
    </div>
  );
}
