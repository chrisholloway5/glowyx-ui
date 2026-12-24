import { WaterfallChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type waterfallChart from "../content/items/waterfall-chart.ts";

const steps = [
  { step: "Start", users: 420, kind: "total" },
  { step: "New", users: 260 },
  { step: "Lost", users: -180 },
  { step: "Back", users: 90 },
];

export default function WaterfallChartVariant({
  orientation,
  labels,
  connectors,
  size,
}: CombinationOf<typeof waterfallChart>) {
  return (
    <WaterfallChart
      data={steps}
      index="step"
      valueKey="users"
      kindKey="kind"
      total="End"
      orientation={orientation}
      labels={labels}
      connectors={connectors === "with"}
      size={size}
      label="Users"
      locale="en-US"
      className="w-72"
    />
  );
}
