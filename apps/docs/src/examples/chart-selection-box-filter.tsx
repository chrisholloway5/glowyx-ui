"use client";

import { ChartBars, ChartFrame, ChartPlot, ChartSelectionBox } from "glowyx-ui";
import { useState } from "react";

const reasons = ["Late", "Damaged", "Wrong item", "Too small"];
const weeks = Array.from({ length: 16 }, (_, i) => {
  const parts = [6 + ((i * 5) % 9), 3 + ((i * 7) % 5), 4 + ((i * 3) % 4), i > 9 ? 14 + (i % 4) : 5];
  return { week: `W${i + 1}`, returns: parts.reduce((sum, part) => sum + part, 0), parts };
});

export default function ChartSelectionBoxFilter() {
  const [rows, setRows] = useState<number[]>([]);
  const shown = rows.length > 0 ? rows.flatMap((row) => weeks[row] ?? []) : weeks;
  const byReason = reasons.map((reason, i) => ({
    reason,
    returns: shown.reduce((sum, { parts }) => sum + (parts[i] ?? 0), 0),
  }));
  return (
    <div className="grid w-full max-w-3xl gap-6 md:grid-cols-2">
      <ChartFrame
        data={weeks}
        index="week"
        mode="band"
        swatch="bar"
        series={[{ key: "returns", label: "Returns" }]}
        label="Returns by week"
        locale="en-US"
      >
        <ChartPlot>
          <ChartBars />
        </ChartPlot>
        <ChartSelectionBox
          axis="index"
          defaultBoxed={{ from: 10, to: 15 }}
          onBoxedChange={(_, inside) => setRows(inside)}
        />
      </ChartFrame>
      <ChartFrame
        data={byReason}
        index="reason"
        mode="band"
        orientation="horizontal"
        swatch="bar"
        series={[{ key: "returns", label: "Returns", color: "var(--chart-2)" }]}
        label="Reasons in the weeks picked"
        locale="en-US"
      >
        <ChartPlot>
          <ChartBars labels="outside" />
        </ChartPlot>
      </ChartFrame>
    </div>
  );
}
