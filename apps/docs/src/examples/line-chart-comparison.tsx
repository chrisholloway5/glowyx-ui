import { LineChart } from "glowyx-ui";

const takings = [
  { day: "Mon", thisWeek: 1840, lastWeek: 1610 },
  { day: "Tue", thisWeek: 1610, lastWeek: 1500 },
  { day: "Wed", thisWeek: 1930, lastWeek: 1700 },
  { day: "Thu", thisWeek: 2010, lastWeek: 1900 },
  { day: "Fri", thisWeek: 2320, lastWeek: 2150 },
  { day: "Sat", thisWeek: 2780, lastWeek: 2540 },
  { day: "Sun", thisWeek: 2410, lastWeek: 2290 },
];

export default function LineChartComparison() {
  return (
    <LineChart
      data={takings}
      index="day"
      series={[
        { key: "thisWeek", label: "This week", area: true },
        { key: "lastWeek", label: "Last week", color: "var(--muted-foreground)" },
      ]}
      label="Takings, this week and last week"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
