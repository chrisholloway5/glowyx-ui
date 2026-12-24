import { RangeAreaChart } from "glowyx-ui";

const days = [
  { day: "Mon", low: 52, high: 118 },
  { day: "Tue", low: 49, high: 131 },
  { day: "Wed", low: 54, high: 109 },
  { day: "Thu", low: 51, high: 164 },
  { day: "Fri", low: 47, high: 122 },
  { day: "Sat", low: 50, high: 143 },
  { day: "Sun", low: 53, high: 104 },
];

export default function RangeAreaChartExtremes() {
  return (
    <RangeAreaChart
      data={days}
      index="day"
      ranges={[{ key: "pulse", label: "Beats per minute", low: "low", high: "high" }]}
      labels="extremes"
      edges
      curve="step"
      label="Heart rate by day"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
