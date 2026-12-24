import { MirrorBarChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type mirrorBarChart from "../content/items/mirror-bar-chart.ts";

const residents = [
  { age: "0 to 19", women: 44, men: 47 },
  { age: "20 to 39", women: 66, men: 64 },
  { age: "40 to 59", women: 56, men: 55 },
  { age: "60 and over", women: 50, men: 40 },
];

export default function MirrorBarChartVariant({
  orientation,
  names,
  joined,
  measure,
  size,
}: CombinationOf<typeof mirrorBarChart>) {
  return (
    <MirrorBarChart
      data={residents}
      index="age"
      sides={[
        { key: "women", label: "Women" },
        { key: "men", label: "Men" },
      ]}
      orientation={orientation}
      names={names}
      joined={joined === "joined"}
      measure={measure}
      size={size}
      label="Residents by age"
      locale="en-US"
      className="w-104 max-w-full"
    />
  );
}
