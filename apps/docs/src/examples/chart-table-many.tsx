import { ChartTable } from "glowyx-ui";

const readings = Array.from({ length: 400 }, (_, i) => ({
  day: new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10),
  high: 14 + Math.round(90 * Math.sin((i - 80) / 58)) / 10,
  low: 6 + Math.round(70 * Math.sin((i - 90) / 58)) / 10,
}));

export default function ChartTableMany() {
  return (
    <ChartTable
      data={readings}
      index="day"
      indexScale="time"
      series={[
        { key: "high", label: "High" },
        { key: "low", label: "Low" },
      ]}
      maxRows={10}
      format={{ style: "unit", unit: "celsius" }}
      label="Temperatures by day"
      indexLabel="Day"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
