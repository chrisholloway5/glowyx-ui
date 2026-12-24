import { MirrorBarChart } from "glowyx-ui";

const months = [
  { month: "Jan", in: 18200, out: 15900 },
  { month: "Feb", in: 16400, out: 16100 },
  { month: "Mar", in: 21300, out: 17800 },
  { month: "Apr", in: 19700, out: 22400 },
  { month: "May", in: 23100, out: 18300 },
  { month: "Jun", in: 24800, out: 19200 },
];

export default function MirrorBarChartMoney() {
  return (
    <MirrorBarChart
      data={months}
      index="month"
      sides={[
        { key: "in", label: "Money in", color: "var(--chart-4)" },
        { key: "out", label: "Money out", color: "var(--chart-2)" },
      ]}
      orientation="vertical"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Money in and out by month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
