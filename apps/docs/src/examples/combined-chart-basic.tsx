import { CombinedChart } from "glowyx-ui";

const months = [
  { month: "Jan", now: 18200, before: 15400 },
  { month: "Feb", now: 17100, before: 16900 },
  { month: "Mar", now: 21900, before: 18300 },
  { month: "Apr", now: 23400, before: 21200 },
  { month: "May", now: 22800, before: 23600 },
  { month: "Jun", now: 26700, before: 24100 },
  { month: "Jul", now: 29300, before: 25500 },
  { month: "Aug", now: 27900, before: 27200 },
];

export default function CombinedChartBasic() {
  return (
    <CombinedChart
      data={months}
      index="month"
      series={[
        { key: "now", label: "This year", type: "bar" },
        { key: "before", label: "Last year", type: "line" },
      ]}
      label="Revenue by month"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      className="w-full"
    />
  );
}
