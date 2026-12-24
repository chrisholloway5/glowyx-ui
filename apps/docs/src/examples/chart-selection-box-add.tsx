"use client";

import { AreaChart, ChartSelectionBox } from "glowyx-ui";
import { useState } from "react";

const hours = [
  4, 3, 3, 5, 9, 18, 34, 52, 49, 36, 31, 35, 41, 38, 33, 36, 47, 63, 58, 42, 29, 21, 13, 7,
];
const load = hours.map((cars, hour) => ({ hour: `${hour}:00`, cars }));

export default function ChartSelectionBoxAdd() {
  const [rows, setRows] = useState<number[]>([]);
  const cars = rows.reduce((sum, row) => sum + (hours[row] ?? 0), 0);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <AreaChart
        data={load}
        index="hour"
        series={[{ key: "cars", label: "Cars" }]}
        label="Cars on the bridge by hour"
        locale="en-US"
      >
        <ChartSelectionBox
          axis="index"
          mode="add"
          defaultBoxed={{ from: 16, to: 18, kept: [{ from: 6, to: 8 }] }}
          onBoxedChange={(_, inside) => setRows(inside)}
          addLabel="Add hours"
        />
      </AreaChart>
      <p className="text-sm">
        {rows.length > 0
          ? `${cars} cars in the ${rows.length} rush hours.`
          : "Pick the rush hours."}
      </p>
    </div>
  );
}
