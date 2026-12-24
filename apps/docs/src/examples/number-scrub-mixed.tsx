"use client";

import { Button, NumberFieldCompact } from "glowyx-ui";
import { useState } from "react";

const drawn = [120, 240, 180];

export default function NumberScrubMixed() {
  const [widths, setWidths] = useState(drawn);
  return (
    <div className="flex w-full max-w-60 flex-col items-start gap-4">
      <div aria-hidden="true" className="flex w-full flex-col gap-1.5">
        {widths.map((width, place) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: the shapes stay in their order
            key={place}
            className="h-3 max-w-full rounded-full bg-primary"
            style={{ width }}
          />
        ))}
      </div>
      <p className="text-muted-foreground text-sm">3 shapes selected</p>
      <NumberFieldCompact
        label="Width"
        handle="W"
        unit="px"
        min={8}
        max={240}
        mixed={widths.some((width) => width !== widths[0])}
        value={widths[0]}
        onValueChange={(width) => width !== null && setWidths(widths.map(() => width))}
      />
      <Button variant="ghost" size="sm" onClick={() => setWidths(drawn)}>
        Start again
      </Button>
    </div>
  );
}
