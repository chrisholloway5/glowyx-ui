import { RangeBarChart } from "glowyx-ui";

const routes = [
  { route: "To the airport", low: 24, high: 41, usual: 29, lowBefore: 27, highBefore: 55 },
  { route: "To the port", low: 18, high: 30, usual: 22, lowBefore: 19, highBefore: 34 },
  { route: "Ring road", low: 32, high: 58, usual: 40, lowBefore: 30, highBefore: 49 },
];

export default function RangeBarChartTwo() {
  return (
    <RangeBarChart
      data={routes}
      index="route"
      ranges={[
        {
          key: "now",
          label: "This year",
          low: "low",
          high: "high",
          marker: { key: "usual", label: "Usual" },
        },
        { key: "before", label: "Last year", low: "lowBefore", high: "highBefore" },
      ]}
      label="Fastest and slowest journeys"
      format={{ style: "unit", unit: "minute" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
