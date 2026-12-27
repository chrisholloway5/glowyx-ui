import { ChartBrush, ChartRangePresets, LineChart } from "glowyx-ui";

const days = Array.from({ length: 120 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),
  orders: 40 + ((i * 29) % 31) + Math.round(i / 6),
  returns: 8 + ((i * 17) % 11),
}));

export default function ChartBrushPresets() {
  return (
    <LineChart
      className="w-full max-w-xl"
      data={days}
      index="day"
      indexScale="time"
      series={[
        { key: "orders", label: "Orders" },
        { key: "returns", label: "Returns" },
      ]}
      label="Orders and returns"
    >
      <ChartRangePresets
        options={[
          { label: "7 days", value: 7 },
          { label: "30 days", value: 30 },
          { label: "All", value: null },
        ]}
      />
      <ChartBrush preview="line" />
    </LineChart>
  );
}
