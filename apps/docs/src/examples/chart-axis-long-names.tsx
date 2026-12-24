import { AreaChart } from "glowyx-ui";

const stops = [
  { stop: "Central Station", waiting: 210 },
  { stop: "Museum of Natural History", waiting: 140 },
  { stop: "Botanical Garden", waiting: 90 },
  { stop: "University Hospital", waiting: 175 },
  { stop: "Harbour Ferry Terminal", waiting: 120 },
];

export default function ChartAxisLongNames() {
  return (
    <AreaChart
      data={stops}
      index="stop"
      series={[{ key: "waiting", label: "Waiting" }]}
      curve="step"
      indexAxis={{ labels: "all" }}
      label="People waiting at each stop"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
