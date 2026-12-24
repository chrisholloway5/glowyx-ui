import { AreaChart } from "glowyx-ui";

const runs = [
  { week: 1, distance: 4.1 },
  { week: 2, distance: 6.3 },
  { week: 3, distance: 5.2 },
  { week: 4, distance: 8.4 },
  { week: 5, distance: 7.6 },
  { week: 6, distance: 11.2 },
  { week: 7, distance: 9.8 },
];

export default function ChartAnnotationsTrend() {
  return (
    <AreaChart
      data={runs}
      index="week"
      series={[{ key: "distance", label: "Distance" }]}
      layout="overlaid"
      indexAxis={{ title: "Week" }}
      annotations={[{ type: "trend" }]}
      format={{ style: "unit", unit: "kilometer" }}
      label="Distance run by week"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
