"use client";

import { Label, Switch, useScrollLock } from "glowyx-ui";
import { useRef, useState } from "react";

const lines = Array.from(
  { length: 24 },
  (_, i) => `Row ${i + 1}: seats ${i * 8 + 1} to ${i * 8 + 8}`,
);

export default function UseScrollLockBox() {
  const list = useRef<HTMLUListElement>(null);
  const [held, setHeld] = useState(false);
  useScrollLock(held, { target: list });

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Label>
        <Switch checked={held} onCheckedChange={setHeld} /> Hold the list still
      </Label>
      <ul
        ref={list}
        aria-label="Rows"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
        tabIndex={0}
        className="h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-muted/50 text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {lines.map((line) => (
          <li key={line} className="bg-card px-3 py-2 text-card-foreground tabular-nums">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
