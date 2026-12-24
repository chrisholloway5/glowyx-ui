"use client";

import { TimelineChart, Toggle, ToggleGroup } from "glowyx-ui";
import { useState } from "react";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const start = Date.UTC(2025, 0, 1);

/** A year of two servers: maintenance of two hours each month, and some restarts of a second. */
const log = ["Server A", "Server B"].flatMap((server, s) => [
  ...Array.from({ length: 12 }, (_, month) => {
    const from = Date.UTC(2025, month, 6 + s * 7, 2);
    return { server, state: "maintenance", from, to: from + 120 * MINUTE };
  }),
  ...Array.from({ length: 9 }, (_, i) => {
    const from = start + ((i * i * 5 + i * 13 + s * 21) % 360) * DAY + (i + 3) * 60 * MINUTE;
    return { server, state: "restart", from, to: from + 1000 };
  }),
]);

const spans = { Year: 365, Quarter: 90, Month: 31 };
type Span = keyof typeof spans;

export default function TimelineChartZoom() {
  const [span, setSpan] = useState<Span>("Year");
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <ToggleGroup
        aria-label="Shown period"
        className="self-start"
        value={[span]}
        onValueChange={([next]) => {
          if (next) setSpan(next as Span);
        }}
      >
        {Object.keys(spans).map((name) => (
          <Toggle key={name} value={name}>
            {name}
          </Toggle>
        ))}
      </ToggleGroup>
      <TimelineChart
        data={log}
        laneKey="server"
        startKey="from"
        endKey="to"
        stateKey="state"
        states={[
          { value: "maintenance", label: "Maintenance", tone: "info" },
          { value: "restart", label: "Restart", tone: "error" },
        ]}
        range={[start, start + spans[span] * DAY]}
        indexLabel="Server"
        label="Interruptions of two servers"
        locale="en-US"
      />
    </div>
  );
}
