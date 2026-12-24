import { LineChart } from "glowyx-ui";

const prices = [
  { from: "2026-01-01", price: 1.62 },
  { from: "2026-02-16", price: 1.68 },
  { from: "2026-04-01", price: 1.59 },
  { from: "2026-07-13", price: 1.74 },
  { from: "2026-08-03", price: 1.71 },
  { from: "2026-11-01", price: 1.65 },
  { from: "2026-12-31", price: 1.65 },
];

export default function LineChartStep() {
  return (
    <LineChart
      data={prices}
      index="from"
      indexScale="time"
      series={[{ key: "price", label: "Price per litre" }]}
      label="Price of diesel per litre in 2026"
      curve="step"
      baseline="data"
      format={{ style: "currency", currency: "EUR" }}
      indexLabel="From"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
