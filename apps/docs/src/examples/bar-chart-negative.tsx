import { BarChart } from "glowyx-ui";

const months = [
  { month: "Jan", profit: 6200 },
  { month: "Feb", profit: 4800 },
  { month: "Mar", profit: -1900 },
  { month: "Apr", profit: 2400 },
  { month: "May", profit: 5300 },
  { month: "Jun", profit: 7100 },
  { month: "Jul", profit: 6600 },
  { month: "Aug", profit: -2800 },
  { month: "Sep", profit: 3900 },
  { month: "Oct", profit: 7400 },
  { month: "Nov", profit: 9800 },
  { month: "Dec", profit: 12400 },
];

export default function BarChartNegative() {
  return (
    <BarChart
      data={months}
      index="month"
      series={[{ key: "profit", label: "Profit" }]}
      label="Profit by month"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
