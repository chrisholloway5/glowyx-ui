import { AreaChart } from "glowyx-ui";

const orders = [
  { month: "Jan", now: 310, before: 280 },
  { month: "Feb", now: 290, before: 310 },
  { month: "Mar", now: 420, before: 330 },
  { month: "Apr", now: 390, before: 390 },
];

export default function ChartTooltipCompare() {
  return (
    <AreaChart
      data={orders}
      index="month"
      series={[
        { key: "now", label: "This year" },
        { key: "before", label: "Last year" },
      ]}
      layout="overlaid"
      tooltip={{ compare: "before" }}
      label="Orders against last year"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
