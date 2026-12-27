"use client";

import { OrgChart, OrgChartNode, type TreeNode } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type orgChart from "../content/items/org-chart.ts";

const people: TreeNode<string>[] = [
  {
    id: "ana",
    label: "Ana Silva",
    data: "Director",
    children: [
      {
        id: "tom",
        label: "Tom Baker",
        data: "Design",
        children: [
          { id: "lea", label: "Lea Fischer", data: "Screens" },
          { id: "noah", label: "Noah Clarke", data: "Research" },
        ],
      },
      { id: "mei", label: "Mei Tanaka", data: "Web" },
      { id: "omar", label: "Omar Haddad", data: "Sales" },
    ],
  },
];

export default function OrgChartVariant({
  layout,
  size,
  lines,
  leaves,
  state,
}: CombinationOf<typeof orgChart>) {
  return (
    <OrgChart
      label="Company"
      nodes={people}
      layout={layout}
      size={size}
      lines={lines}
      stackLeaves={leaves === "stacked"}
      defaultExpanded={state === "closed" ? ["ana"] : true}
      focusId={state === "focused" ? "noah" : null}
      className={layout === "chart" ? "w-216" : "w-72"}
    >
      {(node) => <OrgChartNode description={node.data} />}
    </OrgChart>
  );
}
