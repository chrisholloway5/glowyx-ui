import { RangeBarChart } from "glowyx-ui";

const months = [
  { month: "Jan", low: -9, high: 11 },
  { month: "Feb", low: -7, high: 14 },
  { month: "Mar", low: -4, high: 19 },
  { month: "Apr", low: -1, high: 24 },
  { month: "May", low: 4, high: 28 },
  { month: "Jun", low: 8, high: 33 },
  { month: "Jul", low: 11, high: 36 },
  { month: "Aug", low: 10, high: 34 },
  { month: "Sep", low: 6, high: 29 },
  { month: "Oct", low: 1, high: 23 },
  { month: "Nov", low: -3, high: 16 },
  { month: "Dec", low: -8, high: 12 },
];

export default function RangeBarChartTemperature() {
  return (
    <RangeBarChart
      data={months}
      index="month"
      lowKey="low"
      highKey="high"
      orientation="vertical"
      shape="capsule"
      labels="none"
      rangeLabel="Temperature"
      lowLabel="Coldest"
      highLabel="Warmest"
      label="Coldest and warmest of each month"
      format={{ style: "unit", unit: "celsius" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
