"use client";

import { IconTile, OrgChart, OrgChartNode, type OrgChartNodeProps, type TreeNode } from "glowyx-ui";
import { HammerIcon, type LucideIcon, SproutIcon, StoreIcon, TruckIcon } from "lucide-react";

interface Team {
  text: string;
  icon: LucideIcon;
  tone: OrgChartNodeProps["tone"];
}

const teams: TreeNode<Team>[] = [
  {
    id: "nursery",
    label: "Garden centre",
    data: { text: "64 people", icon: SproutIcon, tone: "brand" },
    children: [
      {
        id: "growing",
        label: "Growing",
        data: { text: "28 people", icon: SproutIcon, tone: "success" },
        children: [
          {
            id: "seeds",
            label: "Seeds",
            data: { text: "9 people", icon: SproutIcon, tone: "success" },
          },
          {
            id: "trees",
            label: "Trees",
            data: { text: "19 people", icon: SproutIcon, tone: "success" },
          },
        ],
      },
      { id: "shop", label: "Shop", data: { text: "21 people", icon: StoreIcon, tone: "info" } },
      {
        id: "delivery",
        label: "Delivery",
        data: { text: "9 people", icon: TruckIcon, tone: "warning" },
      },
      {
        id: "building",
        label: "Garden building",
        data: { text: "6 people", icon: HammerIcon, tone: "error" },
      },
    ],
  },
];

export default function OrgChartTeams() {
  return (
    <OrgChart
      label="Teams"
      nodes={teams}
      defaultExpanded
      lines="square"
      labels={{ team: (name, count) => `${count} teams in ${name}` }}
    >
      {({ data }) => {
        const Icon = data?.icon ?? SproutIcon;
        return (
          <OrgChartNode
            description={data?.text}
            tone={data?.tone}
            media={
              <IconTile size="sm">
                <Icon />
              </IconTile>
            }
          />
        );
      }}
    </OrgChart>
  );
}
