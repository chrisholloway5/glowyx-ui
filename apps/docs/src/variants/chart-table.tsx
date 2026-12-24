import { ChartTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartTable from "../content/items/chart-table.ts";

const costs = [
  { month: "Jan", rent: 1200, food: 480 },
  { month: "Feb", rent: 1150, food: null },
  { month: "Mar", rent: 1240, food: 510 },
];

export default function ChartTableVariant({ size, bars, total }: CombinationOf<typeof chartTable>) {
  return (
    <ChartTable
      data={costs}
      index="month"
      series={[
        { key: "rent", label: "Rent" },
        { key: "food", label: "Food" },
      ]}
      size={size}
      bars={bars}
      total={total}
      label="Costs by month"
      indexLabel="Month"
      locale="en-US"
      className="w-72"
    />
  );
}
