"use client";

import { AreaChart, ChartBars, ChartFrame, ChartGroup, ChartPlot } from "glowyx-ui";

const DAY = 86_400_000;
const first = Date.UTC(2026, 9, 5);

// From Monday to Sunday, midnight to midnight: a row for each hour, and one for each day.
const hours = Array.from({ length: 7 * 24 + 1 }, (_, hour) => ({
  at: new Date(first + hour * 3_600_000).toISOString(),
  visitors: Math.max(0, Math.round(190 * Math.sin(((hour % 24) - 7) / 4.6) + ((hour * 17) % 23))),
}));
const days = [412, 388, 455, 470, 623, 910, 742].map((orders, day) => ({
  day: new Date(first + day * DAY).toISOString(),
  orders,
}));

export default function ChartGroupDaysAndHours() {
  return (
    <ChartGroup tooltip="each" className="flex w-full max-w-xl flex-col gap-6">
      <AreaChart
        data={hours}
        index="at"
        indexScale="time"
        series={[{ key: "visitors", label: "Visitors" }]}
        size="sm"
        label="Visitors by the hour"
        showLabel
        locale="en-US"
      />
      <ChartFrame
        data={days}
        index="day"
        indexScale="time"
        extents={days.map((_, day) => [first + day * DAY, first + (day + 1) * DAY])}
        rowText={(row) => ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][row] ?? ""}
        mode="band"
        swatch="bar"
        series={[{ key: "orders", label: "Orders", color: "var(--chart-2)" }]}
        size="sm"
        label="Orders by the day"
        showLabel
        locale="en-US"
      >
        <ChartPlot>
          <ChartBars />
        </ChartPlot>
      </ChartFrame>
    </ChartGroup>
  );
}
