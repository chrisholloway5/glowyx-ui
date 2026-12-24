import { ChartTable } from "glowyx-ui";

const costs = [
  { month: "Jan", rent: 1200, food: 480, travel: 160 },
  { month: "Feb", rent: 1200, food: 455, travel: 90 },
  { month: "Mar", rent: 1200, food: 510, travel: 420 },
];

export default function ChartTableTotal() {
  return (
    <ChartTable
      data={costs}
      index="month"
      series={[
        { key: "rent", label: "Rent" },
        { key: "food", label: "Food" },
        { key: "travel", label: "Travel" },
      ]}
      total="sum"
      size="sm"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      label="Costs by month"
      indexLabel="Month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
