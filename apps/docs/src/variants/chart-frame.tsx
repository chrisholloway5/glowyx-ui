"use client";

import { ChartFrame, ChartPlot, useChartFrame } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartFrame from "../content/items/chart-frame.ts";

const teams = [
  { team: "North", sales: 42, returns: 6 },
  { team: "South", sales: 31, returns: 9 },
  { team: "East", sales: 55, returns: 4 },
];

function Dots() {
  const { visible, series, values, point } = useChartFrame();
  return visible.flatMap((row) =>
    series.map(({ index, color }) => {
      const { x, y } = point(row, values[index]?.[row] ?? 0);
      return (
        <span
          key={`${row} ${index}`}
          className="absolute size-3 -translate-1/2 rounded-full forced-colors:bg-[CanvasText]!"
          style={{ left: `${x}%`, top: `${y}%`, background: color }}
        />
      );
    }),
  );
}

export default function ChartFrameVariant({ state, ...look }: CombinationOf<typeof chartFrame>) {
  return (
    <ChartFrame
      data={state === "empty" ? [] : teams}
      index="team"
      series={[
        { key: "sales", label: "Sales" },
        { key: "returns", label: "Returns" },
      ]}
      mode="band"
      swatch="dot"
      {...look}
      {...(state === "selected" ? { defaultValue: "South" } : {})}
      label="Sales and returns"
      locale="en-US"
      className="w-72"
    >
      <ChartPlot>
        <Dots />
      </ChartPlot>
    </ChartFrame>
  );
}
