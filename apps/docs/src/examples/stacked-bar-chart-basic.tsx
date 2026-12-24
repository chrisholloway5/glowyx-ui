import { StackedBarChart } from "glowyx-ui";

const revenue = [
  { month: "Jan", basic: 4200, team: 6100, company: 2900 },
  { month: "Feb", basic: 4400, team: 6600, company: 3400 },
  { month: "Mar", basic: 4100, team: 7300, company: 4800 },
  { month: "Apr", basic: 4600, team: 7900, company: 5100 },
  { month: "May", basic: 4900, team: 8800, company: 6300 },
  { month: "Jun", basic: 5200, team: 9400, company: 7700 },
];

export default function StackedBarChartBasic() {
  return (
    <StackedBarChart
      data={revenue}
      index="month"
      series={[
        { key: "basic", label: "Basic" },
        { key: "team", label: "Team" },
        { key: "company", label: "Company" },
      ]}
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      label="Revenue by plan"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
