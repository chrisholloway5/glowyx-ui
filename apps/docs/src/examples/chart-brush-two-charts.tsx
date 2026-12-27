"use client";

import { BarChart, ChartBrush, type ChartRange, LineChart } from "glowyx-ui";
import { useState } from "react";

const weeks = Array.from({ length: 52 }, (_, i) => ({
  week: `Week ${i + 1}`,
  signups: 120 + ((i * 43) % 70) + i,
  cancelled: 30 + ((i * 19) % 25),
}));

export default function ChartBrushTwoCharts() {
  const [range, setRange] = useState<ChartRange>([40, 51]);
  return (
    <div className="grid w-full min-w-0 gap-4">
      <LineChart
        data={weeks}
        index="week"
        series={[{ key: "signups", label: "Sign-ups" }]}
        label="Sign-ups by week"
        range={range}
        size="sm"
      />
      <BarChart
        data={weeks}
        index="week"
        series={[{ key: "cancelled", label: "Cancelled" }]}
        label="Cancelled by week"
        range={range}
        size="sm"
      />
      <ChartBrush
        data={weeks}
        index="week"
        series={[{ key: "signups", label: "Sign-ups" }]}
        preview="bar"
        label="Weeks shown in both charts"
        range={range}
        onRangeChange={setRange}
      />
    </div>
  );
}
