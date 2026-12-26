import { DrillBarChart, type HierarchyNode } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type drillBarChart from "../content/items/drill-bar-chart.ts";

const shops: HierarchyNode = {
  name: "All shops",
  children: [
    {
      id: "north",
      name: "North",
      children: [
        { name: "Leeds", value: 420 },
        { name: "York", value: 260 },
      ],
    },
    { id: "south", name: "South", value: 510 },
    { id: "online", name: "Online" },
  ],
};
const never = () => new Promise<HierarchyNode[]>(() => {});

export default function DrillBarChartVariant({
  orientation,
  labels,
  size,
  state,
}: CombinationOf<typeof drillBarChart>) {
  return (
    <DrillBarChart
      data={shops}
      orientation={orientation}
      labels={labels}
      size={size}
      defaultRootId={state === "opened" ? "north" : state === "loading" ? "online" : null}
      loadChildren={never}
      hasChildren={({ id }) => id === "online"}
      label="Orders by shop"
      locale="en-US"
      className="w-80 max-w-[80vw]"
    />
  );
}
