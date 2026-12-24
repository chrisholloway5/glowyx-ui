import { DifferenceChart } from "glowyx-ui";

const months = [
  { month: "Jan", spent: 8200, budget: 9000 },
  { month: "Feb", spent: 8900, budget: 9000 },
  { month: "Mar", spent: 9900, budget: 9200 },
  { month: "Apr", spent: 10400, budget: 9200 },
  { month: "May", spent: 9100, budget: 9500 },
  { month: "Jun", spent: 8700, budget: 9500 },
];

export default function DifferenceChartCosts() {
  return (
    <DifferenceChart
      data={months}
      index="month"
      first={{ key: "spent", label: "Spent" }}
      second={{ key: "budget", label: "Budget" }}
      goodWhen="below"
      aboveLabel="Over"
      belowLabel="Left"
      total
      label="Cloud costs against the budget"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
