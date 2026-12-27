import { AreaChart, ChartBrush } from "glowyx-ui";

const days = Array.from({ length: 90 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),
  visits: 400 + Math.round(120 * Math.sin(i / 7)) + ((i * 37) % 90),
}));

export default function ChartBrushBasic() {
  return (
    <AreaChart
      className="w-full max-w-xl"
      data={days}
      index="day"
      indexScale="time"
      series={[{ key: "visits", label: "Visits" }]}
      defaultRange={[Date.UTC(2026, 1, 1), Date.UTC(2026, 1, 28)]}
      label="Visits by day"
    >
      <ChartBrush />
    </AreaChart>
  );
}
