import { AreaChart, ChartGroup } from "glowyx-ui";

const weeks = Array.from({ length: 12 }, (_, i) => `W${i + 1}`);
const shops = [
  { label: "North", level: 62 },
  { label: "Station", level: 118 },
  { label: "Harbour", level: 34 },
].map(({ label, level }, shop) => ({
  label,
  data: weeks.map((week, i) => ({
    week,
    orders: Math.round(level * (0.8 + i * 0.03 + ((i * 5 + shop * 3) % 7) * 0.05)),
  })),
}));

export default function ChartGroupScale() {
  return (
    <ChartGroup
      sync={["cursor", "scale"]}
      tooltip="each"
      label="Orders by shop"
      className="@container w-full max-w-2xl"
    >
      <div className="grid gap-5 @lg:grid-cols-3">
        {shops.map(({ label, data }) => (
          <AreaChart
            key={label}
            data={data}
            index="week"
            series={[{ key: "orders", label: "Orders" }]}
            size="sm"
            label={label}
            showLabel
            locale="en-US"
          />
        ))}
      </div>
    </ChartGroup>
  );
}
