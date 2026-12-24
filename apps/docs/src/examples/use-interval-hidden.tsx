"use client";

import { Label, Switch, useInterval } from "glowyx-ui";
import { useState } from "react";

export default function UseIntervalHidden() {
  const [asking, setAsking] = useState(true);
  const [always, setAlways] = useState(0);
  const [resting, setResting] = useState(0);

  useInterval(() => setAlways(always + 1), asking ? 3000 : null);
  useInterval(() => setResting(resting + 1), asking ? 3000 : null, { whenHidden: "pause" });

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">Always asks</dt>
          <dd className="font-semibold text-2xl tabular-nums">{always}</dd>
        </div>
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">Rests when hidden</dt>
          <dd className="font-semibold text-2xl tabular-nums">{resting}</dd>
        </div>
      </dl>
      <p className="text-sm">
        Go to another tab for a while and come back: the second one has rested, and asks at once.
      </p>
      <Label>
        <Switch checked={asking} onCheckedChange={setAsking} /> Ask every three seconds
      </Label>
    </div>
  );
}
