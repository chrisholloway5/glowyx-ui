import { BarChart } from "glowyx-ui";

const quarters = [
  { quarter: "Q1", revenue: 184000, before: 162000 },
  { quarter: "Q2", revenue: 201000, before: 195000 },
  { quarter: "Q3", revenue: 176000, before: 208000 },
  { quarter: "Q4", revenue: 243000, before: 214000 },
];

export default function BarChartCompare() {
  return (
    <BarChart
      data={quarters}
      index="quarter"
      series={[{ key: "revenue", label: "This year" }]}
      compareKey="before"
      compareLabel="Last year"
      changeLabels
      label="Revenue by quarter, this year and last"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
