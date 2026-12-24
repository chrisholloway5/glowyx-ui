"use client";

import { Button, ProgressRing } from "glowyx-ui";
import { useState } from "react";

export default function ProgressRingValue() {
  const [glasses, setGlasses] = useState(5);
  return (
    <div className="flex flex-col items-center gap-4">
      <ProgressRing
        label="Water today"
        rings={[
          {
            id: "water",
            label: "Water",
            value: glasses,
            goal: 6,
            unit: "glasses",
            color: "var(--chart-4)",
          },
        ]}
        size="lg"
        thickness="thin"
        legend="none"
        center="value"
        locale="en-US"
      />
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setGlasses(0)}>
          Start again
        </Button>
        <Button onClick={() => setGlasses(glasses + 1)}>Add a glass</Button>
      </div>
    </div>
  );
}
