"use client";

import { ChartBars, ChartFrame, ChartPlot, ChartSelectionBox } from "glowyx-ui";
import { useState } from "react";

const days = Array.from({ length: 30 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 5, i + 1)).toISOString().slice(0, 10),
  visitors: 180 + ((i * 47) % 90) + (i % 7 > 4 ? 140 : 0),
}));
const day = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
const write = (row: number | undefined) =>
  row === undefined ? "" : day.format(new Date(days[row]?.day ?? 0));

export default function ChartSelectionBoxPeriod() {
  const [rows, setRows] = useState<number[]>([]);
  const picked = rows.length > 0 ? rows : days.map((_, row) => row);
  const sum = picked.reduce((total, row) => total + (days[row]?.visitors ?? 0), 0);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <p className="text-sm" suppressHydrationWarning>
        <strong className="font-semibold text-2xl tabular-nums" suppressHydrationWarning>
          {sum.toLocaleString("en-US")}
        </strong>{" "}
        visitors from {write(picked[0])} to {write(picked.at(-1))}
      </p>
      <ChartFrame
        data={days}
        index="day"
        indexScale="time"
        mode="band"
        swatch="bar"
        series={[{ key: "visitors", label: "Visitors" }]}
        label="Visitors in June"
        locale="en-US"
      >
        <ChartPlot>
          <ChartBars />
        </ChartPlot>
        <ChartSelectionBox axis="index" onBoxedChange={(_, inside) => setRows(inside)} />
      </ChartFrame>
    </div>
  );
}
