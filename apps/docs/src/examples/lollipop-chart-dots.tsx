import { LollipopChart } from "glowyx-ui";

const months = [
  { month: "Jan", price: 312 },
  { month: "Feb", price: 318 },
  { month: "Mar", price: 309 },
  { month: "Apr", price: 325 },
  { month: "May", price: 331 },
  { month: "Jun", price: 328 },
  { month: "Jul", price: 340 },
  { month: "Aug", price: 344 },
];

export default function LollipopChartDots() {
  return (
    <LollipopChart
      data={months}
      index="month"
      valueKey="price"
      valueLabel="Average price"
      orientation="vertical"
      stem={false}
      baseline="data"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      label="Average order value by month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
