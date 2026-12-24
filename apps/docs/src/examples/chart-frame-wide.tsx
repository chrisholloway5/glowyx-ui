"use client";

import { ChartFrame, ChartPlot, useChartFrame } from "glowyx-ui";

const days = Array.from({ length: 60 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
  steps: 5200 + Math.round(2600 * Math.sin(i / 4)) + ((i * 37) % 11) * 180,
}));

function Columns() {
  const { visible, values, x, y, band } = useChartFrame();
  return visible.map((row) => (
    <span
      key={row}
      className="absolute bottom-0 rounded-t-sm bg-chart-4 forced-colors:bg-[CanvasText]"
      style={{
        left: `${x(row) - band / 3}%`,
        width: `${(band / 3) * 2}%`,
        top: `${y(values[0]?.[row] ?? 0)}%`,
      }}
    />
  ));
}

export default function ChartFrameWide() {
  return (
    <ChartFrame
      data={days}
      index="day"
      indexScale="time"
      series={[{ key: "steps", label: "Steps", color: "var(--chart-4)" }]}
      mode="band"
      swatch="bar"
      rowWidth="1.5rem"
      label="Steps in the first 60 days of 2026"
      locale="en-US"
      className="w-full max-w-xl"
    >
      <ChartPlot>
        <Columns />
      </ChartPlot>
    </ChartFrame>
  );
}
