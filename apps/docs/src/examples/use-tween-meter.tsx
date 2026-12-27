"use client";

import { Button, useTween } from "glowyx-ui";
import { useState } from "react";

const steps = [20, 55, 80];

export default function UseTweenMeter() {
  const [level, setLevel] = useState(20);
  const shown = useTween(level, { duration: 800 });

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      {/* The bar follows the number that runs, and is hidden: a bar that moves is read at every step. */}
      <div
        aria-hidden="true"
        className="h-3 w-full overflow-hidden rounded-full bg-muted forced-colors:border"
      >
        <div
          className="h-full rounded-full bg-primary forced-colors:bg-[Highlight]"
          style={{ width: `${Math.max(0, Math.min(100, shown))}%` }}
        />
      </div>
      <p aria-hidden="true" className="text-2xl font-semibold tabular-nums">
        {Math.round(shown)}%
      </p>
      {/* The final value, announced once when it changes. */}
      <p role="status" className="sr-only">
        {level}% of the storage is used.
      </p>
      <div className="flex gap-2">
        {steps.map((step) => (
          <Button key={step} variant="outline" size="sm" onClick={() => setLevel(step)}>
            {step}%
          </Button>
        ))}
      </div>
    </div>
  );
}
