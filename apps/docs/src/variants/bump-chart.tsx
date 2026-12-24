import { BumpChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type bumpChart from "../content/items/bump-chart.ts";

const weeks = [
  { week: "W1", north: 32, south: 24, online: 16, partners: 20 },
  { week: "W2", north: 31, south: 28, online: 29, partners: 18 },
  { week: "W3", north: 26, south: 33, online: 34, partners: 21 },
  { week: "W4", north: 27, south: 30, online: 38, partners: 28 },
];

export default function BumpChartVariant({
  variant,
  showRank,
  labels,
  curve,
  size,
}: CombinationOf<typeof bumpChart>) {
  return (
    <BumpChart
      data={weeks}
      index="week"
      series={[
        { key: "north", label: "North" },
        { key: "south", label: "South" },
        { key: "online", label: "Online" },
        { key: "partners", label: "Partners" },
      ]}
      variant={variant}
      showRank={showRank === "with"}
      labels={labels}
      curve={curve}
      size={size}
      label="Orders by shop"
      locale="en-US"
      className="w-120 max-w-[80vw]"
    />
  );
}
