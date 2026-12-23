import { DonutChart } from "glowyx-ui";

const sources = [
  { source: "Search", visits: 4200 },
  { source: "Direct", visits: 2600 },
  { source: "Social", visits: 1500 },
  { source: "Email", visits: 700 },
];

export default function DonutChartBasic() {
  return (
    <DonutChart
      data={sources}
      index="source"
      series={{ key: "visits", label: "Visits" }}
      label="Traffic sources"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
