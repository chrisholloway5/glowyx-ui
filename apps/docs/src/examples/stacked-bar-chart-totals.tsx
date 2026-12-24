import { StackedBarChart } from "glowyx-ui";

const orders = [
  { day: "Mon", fresh: 42, returning: 61, refunds: -8 },
  { day: "Tue", fresh: 38, returning: 72, refunds: -5 },
  { day: "Wed", fresh: 51, returning: 69, refunds: -11 },
  { day: "Thu", fresh: 47, returning: 80, refunds: -6 },
  { day: "Fri", fresh: 66, returning: 94, refunds: -9 },
];

export default function StackedBarChartTotals() {
  return (
    <StackedBarChart
      data={orders}
      index="day"
      series={[
        { key: "fresh", label: "New customers" },
        { key: "returning", label: "Returning" },
        { key: "refunds", label: "Sent back", color: "var(--destructive)" },
      ]}
      labels="total"
      label="Orders by day"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
