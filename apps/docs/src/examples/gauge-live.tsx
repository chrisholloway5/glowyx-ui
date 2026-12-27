"use client";

import { Button, Gauge } from "glowyx-ui";
import { useState } from "react";

const readings = [21, 26, 34, -4, null];
const said = (value: number | null) =>
  value === null ? "Sensor offline" : `${value} degrees outside`;

export default function GaugeLive() {
  const [at, setAt] = useState(0);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <Gauge
        label="Temperature outside"
        showLabel
        value={readings[at] ?? null}
        min={-20}
        max={40}
        sweep={300}
        format={{ style: "unit", unit: "celsius" }}
        noValueLabel="Sensor offline"
        locale="en-US"
      />
      <p aria-live="polite" className="sr-only">
        {said(readings[at] ?? null)}
      </p>
      <Button variant="outline" size="sm" onClick={() => setAt((at + 1) % readings.length)}>
        Next reading
      </Button>
    </div>
  );
}
