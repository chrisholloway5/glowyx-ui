"use client";

import { ChartLegend } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartLegend from "../content/items/chart-legend.ts";

const teams = [
  { key: "north", label: "North" },
  { key: "south", label: "South" },
  { key: "online", label: "Online" },
];

export default function ChartLegendVariant({ values, ...look }: CombinationOf<typeof chartLegend>) {
  return (
    <ChartLegend
      series={teams}
      {...look}
      defaultHidden={["south"]}
      defaultValue="south"
      values={values ? { north: "42", south: "31", online: "55" } : undefined}
      label="Teams"
    />
  );
}
