import { RangeAreaChart } from "glowyx-ui";

const months = [
  { month: "Jan", coastLow: 4, coastHigh: 9, hillsLow: -7, hillsHigh: 1 },
  { month: "Mar", coastLow: 6, coastHigh: 11, hillsLow: -2, hillsHigh: 8 },
  { month: "May", coastLow: 10, coastHigh: 16, hillsLow: 6, hillsHigh: 18 },
  { month: "Jul", coastLow: 14, coastHigh: 20, hillsLow: 11, hillsHigh: 25 },
  { month: "Sep", coastLow: 13, coastHigh: 18, hillsLow: 7, hillsHigh: 18 },
  { month: "Nov", coastLow: 8, coastHigh: 12, hillsLow: -1, hillsHigh: 6 },
];

export default function RangeAreaChartTwo() {
  return (
    <RangeAreaChart
      data={months}
      index="month"
      ranges={[
        { key: "coast", label: "On the coast", low: "coastLow", high: "coastHigh" },
        { key: "hills", label: "In the hills", low: "hillsLow", high: "hillsHigh" },
      ]}
      curve="smooth"
      label="Lowest and highest temperature"
      format={{ style: "unit", unit: "celsius" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
