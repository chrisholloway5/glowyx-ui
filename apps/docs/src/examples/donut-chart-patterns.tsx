import { DonutChart } from "glowyx-ui";
import { SunIcon } from "lucide-react";

const energy = [
  { source: "Solar", share: 46 },
  { source: "Wind", share: 31 },
  { source: "Grid", share: 23 },
];

export default function DonutChartPatterns() {
  return (
    <DonutChart
      data={energy}
      index="source"
      series={{ key: "share", label: "Kilowatt hours" }}
      label="Where today's power came from"
      patterns
      thickness="thick"
      locale="en-US"
      className="w-full max-w-sm"
    >
      <SunIcon aria-hidden="true" className="size-8 text-foreground" />
    </DonutChart>
  );
}
