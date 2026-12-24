import { LollipopChart } from "glowyx-ui";

const pages = [
  { page: "Pricing", area: "Marketing", seconds: 1.4 },
  { page: "Home", area: "Marketing", seconds: 1.8 },
  { page: "Blog", area: "Marketing", seconds: 2.6 },
  { page: "Sign in", area: "App", seconds: 0.9 },
  { page: "Projects", area: "App", seconds: 2.1 },
  { page: "Reports", area: "App", seconds: 3.7 },
  { page: "Search", area: "Help", seconds: 1.2 },
  { page: "Articles", area: "Help", seconds: 1.6 },
];

export default function LollipopChartGroups() {
  return (
    <LollipopChart
      data={pages}
      index="page"
      valueKey="seconds"
      valueLabel="Load time"
      groupKey="area"
      groupLabel="Area"
      format={{ style: "unit", unit: "second" }}
      label="Load time by page"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
