import { DonutChart } from "glowyx-ui";

const spending = [
  { category: "Rent", amount: 1400 },
  { category: "Utilities", amount: 150 },
  { category: "Groceries", amount: 520 },
  { category: "Eating out", amount: 260 },
  { category: "Transport", amount: 210 },
  { category: "Health", amount: 80 },
  { category: "Subscriptions", amount: 40 },
  { category: "Travel", amount: 340 },
];

export default function DonutChartOther() {
  return (
    <DonutChart
      data={spending}
      index="category"
      series={{ key: "amount", label: "Amount" }}
      label="Spending by category"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      locale="en-US"
      className="w-full max-w-sm"
    />
  );
}
