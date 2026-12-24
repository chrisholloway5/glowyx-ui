"use client";

import { AreaChart, Button, ButtonGroup, type ChartRange, ChartZoom } from "glowyx-ui";
import { useState } from "react";

const DAY = 86_400_000;
const last = Date.UTC(2026, 5, 30);
const days = Array.from({ length: 180 }, (_, i) => ({
  day: new Date(last - (179 - i) * DAY).toISOString().slice(0, 10),
  steps: 5_200 + ((i * 377) % 2_900) + Math.round(1_500 * Math.sin(i / 11)),
}));
const periods = [
  { label: "2 weeks", days: 14 },
  { label: "2 months", days: 61 },
  { label: "All", days: null },
];

export default function ChartZoomPeriods() {
  const [range, setRange] = useState<ChartRange>([last - 60 * DAY, last]);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <ButtonGroup aria-label="Period">
        {periods.map((period) => (
          <Button
            key={period.label}
            variant="outline"
            size="sm"
            onClick={() => setRange(period.days ? [last - (period.days - 1) * DAY, last] : null)}
          >
            {period.label}
          </Button>
        ))}
      </ButtonGroup>
      <AreaChart
        data={days}
        index="day"
        indexScale="time"
        series={[{ key: "steps", label: "Steps", color: "var(--chart-4)" }]}
        range={range}
        onRangeChange={setRange}
        label="Steps a day"
        locale="en-US"
      >
        <ChartZoom />
      </AreaChart>
    </div>
  );
}
