import { LineChart } from "glowyx-ui";

const months = [
  { month: "Jan", subscribers: 1840, target: 1900 },
  { month: "Feb", subscribers: 1960, target: 2100 },
  { month: "Mar", subscribers: 2050, target: 2300 },
  { month: "Apr", subscribers: 2210, target: 2500 },
  { month: "May", subscribers: 2430, target: 2700 },
  { month: "Jun", subscribers: 2520, target: 2900 },
  { month: "Jul", subscribers: 2690, target: 3100 },
  { month: "Aug", subscribers: 2830, target: 3300 },
  { month: "Sep", subscribers: 3010, target: 3500 },
  { month: "Oct", subscribers: 3160, target: 3700 },
];

export default function LineChartForecast() {
  return (
    <LineChart
      data={months}
      index="month"
      series={[
        { key: "subscribers", label: "Subscribers", area: true, forecastFrom: "Aug" },
        { key: "target", label: "Target", color: "var(--muted-foreground)" },
      ]}
      label="Subscribers and their forecast"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
