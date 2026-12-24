"use client";

import { ChartFrame, ChartPlot, useChartFrame } from "glowyx-ui";

const readings = [
  { at: "2026-02-03T06:10", temperature: 3.2 },
  { at: "2026-02-03T09:45", temperature: 5.8 },
  { at: "2026-02-03T11:20", temperature: 8.1 },
  { at: "2026-02-03T18:05", temperature: 6.4 },
  { at: "2026-02-04T02:30", temperature: 1.9 },
  { at: "2026-02-04T07:50", temperature: 2.7 },
  { at: "2026-02-04T13:15", temperature: 9.6 },
  { at: "2026-02-04T16:40", temperature: 8.8 },
];

function Readings() {
  const { visible, values, point } = useChartFrame();
  return visible.map((row) => {
    const value = values[0]?.[row];
    if (value === null || value === undefined) return null;
    const { x, y } = point(row, value);
    return (
      <span
        key={row}
        className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-2 forced-colors:bg-[CanvasText]"
        style={{ left: `${x}%`, top: `${y}%` }}
      />
    );
  });
}

export default function ChartFrameTime() {
  return (
    <ChartFrame
      data={readings}
      index="at"
      indexScale="time"
      series={[{ key: "temperature", label: "Temperature", color: "var(--chart-2)" }]}
      swatch="dot"
      format={{ style: "unit", unit: "celsius" }}
      annotations={[
        { type: "line", axis: "value", at: 4, label: "Frost warning", tone: "warning" },
      ]}
      label="Readings of the garden thermometer"
      locale="en-US"
      className="w-full max-w-xl"
    >
      <ChartPlot>
        <Readings />
      </ChartPlot>
    </ChartFrame>
  );
}
