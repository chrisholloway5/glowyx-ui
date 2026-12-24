"use client";

import { ChartFrame, ChartPlot, useChartFrame } from "glowyx-ui";

const animals = [
  { animal: "Bee", weight: 0.0001 },
  { animal: "Mouse", weight: 0.02 },
  { animal: "Cat", weight: 4 },
  { animal: "Horse", weight: 500 },
  { animal: "Elephant", weight: 6000 },
];

function Pins() {
  const { visible, values, point } = useChartFrame();
  return visible.map((row) => {
    const { x, y } = point(row, values[0]?.[row] ?? 1);
    return (
      <span
        key={row}
        className="absolute bottom-0 w-px -translate-x-1/2 bg-foreground/30 forced-colors:bg-[CanvasText]"
        style={{ left: `${x}%`, top: `${y}%` }}
      >
        <span className="absolute -start-1.5 -top-1.5 size-3 rounded-full bg-chart-4 forced-colors:bg-[CanvasText]" />
      </span>
    );
  });
}

export default function ChartFrameLog() {
  return (
    <ChartFrame
      data={animals}
      index="animal"
      series={[{ key: "weight", label: "Weight", color: "var(--chart-4)" }]}
      mode="band"
      swatch="dot"
      valueScale="log"
      format={{ style: "unit", unit: "kilogram", maximumFractionDigits: 4 }}
      label="Weight of animals"
      locale="en-US"
      className="w-full max-w-xl"
    >
      <ChartPlot>
        <Pins />
      </ChartPlot>
    </ChartFrame>
  );
}
