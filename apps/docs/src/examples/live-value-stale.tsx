"use client";

import { Button, LiveValue } from "glowyx-ui";
import { useState } from "react";

const levels = [2.41, 2.44, 2.39, 2.47];

export default function LiveValueStale() {
  const [reading, setReading] = useState({ count: 0, at: Date.UTC(2026, 11, 24, 6) });

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <div>
        <p className="text-muted-foreground text-sm">Water level at the lock</p>
        <LiveValue
          value={levels[reading.count % levels.length]}
          format={{ style: "unit", unit: "meter", minimumFractionDigits: 2 }}
          locale="en-GB"
          size="lg"
          good="neither"
          updatedAt={reading.at}
          staleAfter={5}
        />
      </div>
      <Button
        variant="outline"
        onClick={() => setReading({ count: reading.count + 1, at: Date.now() })}
      >
        Measure again
      </Button>
    </div>
  );
}
