"use client";

import { ChartFrame, ChartPlot, useChartFrame } from "glowyx-ui";

const teams = [
  { team: "North", sales: 42, goal: 40 },
  { team: "South", sales: 31, goal: 38 },
  { team: "East", sales: 55, goal: 45 },
  { team: "West", sales: 28, goal: 30 },
];

/** A column for each row, with a tick where its goal is. All places are in percent of the plot. */
function Columns() {
  const { visible, values, x, y, band } = useChartFrame();
  return visible.map((row) => {
    const sales = values[0]?.[row] ?? 0;
    const goal = values[1]?.[row] ?? 0;
    return (
      <div key={row}>
        <span
          className="absolute rounded-t-sm bg-chart-1 forced-colors:bg-[CanvasText]"
          style={{
            left: `${x(row) - band / 4}%`,
            width: `${band / 2}%`,
            top: `${y(sales)}%`,
            bottom: 0,
          }}
        />
        <span
          className="absolute border-foreground border-t-2 ring-1 ring-card"
          style={{ left: `${x(row) - band / 3}%`, width: `${(band / 3) * 2}%`, top: `${y(goal)}%` }}
        />
      </div>
    );
  });
}

export default function ChartFrameBasic() {
  return (
    <ChartFrame
      data={teams}
      index="team"
      series={[
        { key: "sales", label: "Sales" },
        { key: "goal", label: "Goal", color: "var(--foreground)", swatch: "line" },
      ]}
      mode="band"
      swatch="bar"
      label="Sales and goals by team"
      locale="en-US"
      className="w-full max-w-xl"
    >
      <ChartPlot>
        <Columns />
      </ChartPlot>
    </ChartFrame>
  );
}
