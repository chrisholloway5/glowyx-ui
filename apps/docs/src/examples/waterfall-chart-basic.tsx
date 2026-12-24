import { WaterfallChart } from "glowyx-ui";

const year = [
  { item: "Sales", amount: 9600 },
  { item: "Services", amount: 2400 },
  { item: "Refunds", amount: -1200 },
  { item: "Materials", amount: -3900 },
  { item: "Wages", amount: -3300 },
  { item: "Rent", amount: -1100 },
];

export default function WaterfallChartBasic() {
  return (
    <WaterfallChart
      data={year}
      index="item"
      valueKey="amount"
      total="Profit"
      label="From sales to profit"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
