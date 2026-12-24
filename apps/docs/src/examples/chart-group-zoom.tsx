import { AreaChart, ChartGroup, ChartZoom } from "glowyx-ui";

const days = Array.from({ length: 120 }, (_, day) => ({
  day: new Date(Date.UTC(2026, 2, 1 + day)).toISOString().slice(0, 10),
  rain: Math.max(0, Math.round(9 * Math.sin(day / 6) + ((day * 13) % 11) - 3)),
  river: Math.round(140 + 38 * Math.sin((day - 5) / 6) + ((day * 7) % 9)),
}));

export default function ChartGroupZoom() {
  return (
    <ChartGroup
      label="Rain and river"
      defaultRange={[Date.UTC(2026, 3, 1), Date.UTC(2026, 3, 30)]}
      className="flex w-full max-w-xl flex-col gap-4"
    >
      <AreaChart
        data={days}
        index="day"
        indexScale="time"
        series={[{ key: "rain", label: "Rain", color: "var(--chart-2)" }]}
        format={{ style: "unit", unit: "millimeter" }}
        size="sm"
        label="Rain"
        showLabel
        locale="en-US"
      >
        <ChartZoom />
      </AreaChart>
      <AreaChart
        data={days}
        index="day"
        indexScale="time"
        series={[{ key: "river", label: "Level", color: "var(--chart-1)" }]}
        format={{ style: "unit", unit: "centimeter" }}
        size="sm"
        label="Level of the river"
        showLabel
        locale="en-US"
      >
        <ChartZoom toolbar="none" />
      </AreaChart>
    </ChartGroup>
  );
}
