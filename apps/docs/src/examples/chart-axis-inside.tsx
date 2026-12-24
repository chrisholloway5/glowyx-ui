import { AreaChart } from "glowyx-ui";

const income = [
  { quarter: "Q1", month: "Jan", income: 12400 },
  { quarter: "Q1", month: "Feb", income: 13100 },
  { quarter: "Q1", month: "Mar", income: 14900 },
  { quarter: "Q2", month: "Apr", income: 14200 },
  { quarter: "Q2", month: "May", income: 15800 },
  { quarter: "Q2", month: "Jun", income: 17300 },
];

export default function ChartAxisInside() {
  return (
    <AreaChart
      data={income}
      index="month"
      series={[{ key: "income", label: "Income" }]}
      indexAxis={{ group: "quarter" }}
      valueAxis={{ placement: "inside" }}
      grid={{ dashed: true }}
      guide="both"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Income by month"
      locale="en-US"
      className="w-full max-w-sm"
    />
  );
}
