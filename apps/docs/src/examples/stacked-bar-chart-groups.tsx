import { StackedBarChart } from "glowyx-ui";

const months = [
  { month: "Mar", tickets: 8200, bar: 2100, rent: 3400, artists: 4300, staff: 1700 },
  { month: "Apr", tickets: 9600, bar: 2600, rent: 3400, artists: 5100, staff: 1900 },
  { month: "May", tickets: 7400, bar: 1900, rent: 3400, artists: 4800, staff: 1800 },
  { month: "Jun", tickets: 11200, bar: 3300, rent: 3400, artists: 5600, staff: 2200 },
];

export default function StackedBarChartGroups() {
  return (
    <StackedBarChart
      data={months}
      index="month"
      series={[
        { key: "tickets", label: "Tickets", stack: "Income" },
        { key: "bar", label: "Bar", stack: "Income" },
        { key: "rent", label: "Rent", stack: "Costs" },
        { key: "artists", label: "Artists", stack: "Costs" },
        { key: "staff", label: "Staff", stack: "Costs" },
      ]}
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Income and costs by month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
