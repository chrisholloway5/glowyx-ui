"use client";

import { BarChart, ChartOptions, type ChartOptionsValue, ChartTable, LineChart } from "glowyx-ui";
import { useState } from "react";

const sales = Array.from({ length: 90 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
  sales: 900 + ((i * 53) % 340) + i * 3,
}));
const options = [
  {
    id: "period",
    label: "Period",
    kind: "period" as const,
    priority: 3,
    choices: [
      { value: "14", label: "Last 14 days" },
      { value: "30", label: "Last 30 days" },
      { value: "90", label: "Last 90 days" },
    ],
  },
  {
    id: "view",
    label: "Show as",
    kind: "view" as const,
    priority: 2,
    choices: [
      { value: "bars", label: "Bars" },
      { value: "line", label: "Line" },
      { value: "table", label: "Table" },
    ],
  },
];
const series = [{ key: "sales" as const, label: "Sales" }];

export default function ChartOptionsBasic() {
  const [value, setValue] = useState<ChartOptionsValue>({ period: "14", view: "bars" });
  const rows = sales.slice(-Number(value.period));
  const shared = {
    data: rows,
    index: "day" as const,
    series,
    indexScale: "time" as const,
    label: "Sales by day",
    size: "sm" as const,
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <ChartOptions
        options={options}
        value={value}
        defaults={{ period: "14", view: "bars" }}
        onValueChange={(next) => setValue(next)}
        label="Sales"
      />
      {value.view === "table" ? (
        <ChartTable data={rows} index="day" series={series} label="Sales by day" />
      ) : value.view === "line" ? (
        <LineChart {...shared} />
      ) : (
        <BarChart {...shared} />
      )}
    </div>
  );
}
