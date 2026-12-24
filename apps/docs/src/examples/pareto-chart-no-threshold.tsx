import { ParetoChart } from "glowyx-ui";

const costs = [
  { part: "Rent", amount: 4200 },
  { part: "Wages", amount: 9800 },
  { part: "Stock", amount: 6100 },
  { part: "Power", amount: 900 },
  { part: "Adverts", amount: 1500 },
];

export default function ParetoChartNoThreshold() {
  return (
    <ParetoChart
      data={costs}
      index="part"
      valueKey="amount"
      valueLabel="Cost"
      threshold={false}
      labels="values"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Monthly costs"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
