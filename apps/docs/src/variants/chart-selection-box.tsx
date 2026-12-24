"use client";

import {
  ChartFrame,
  ChartPlot,
  type ChartPoint,
  ChartPoints,
  ChartSelectionBox,
  useChartFrame,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartSelectionBox from "../content/items/chart-selection-box.ts";

const trees = Array.from({ length: 26 }, (_, i) => ({
  age: 4 + ((i * 17) % 47),
  height: 3 + ((i * 17) % 47) * 0.3 + ((i * 7) % 5),
}));
const boxes = {
  both: { from: 14, to: 34, low: 6, high: 13 },
  index: { from: 14, to: 34 },
  value: { low: 6, high: 13 },
};

function Trees() {
  const { visible, values, point } = useChartFrame();
  const points = visible.map((row): ChartPoint => {
    const { x, y } = point(row, values[0]?.[row] ?? 0);
    return { id: String(row), x, y, series: 0 };
  });
  return <ChartPoints points={points} size="sm" />;
}

export default function ChartSelectionBoxVariant({
  axis,
  mode,
  state,
}: CombinationOf<typeof chartSelectionBox>) {
  return (
    <ChartFrame
      data={trees}
      index="age"
      indexScale="number"
      series={[{ key: "height", label: "Height" }]}
      swatch="dot"
      size="sm"
      label="Trees"
      locale="en-US"
      className="w-72"
    >
      <ChartPlot>
        <Trees />
      </ChartPlot>
      <ChartSelectionBox
        axis={axis}
        mode={mode}
        defaultBoxed={state === "selected" ? boxes[axis] : null}
      />
    </ChartFrame>
  );
}
