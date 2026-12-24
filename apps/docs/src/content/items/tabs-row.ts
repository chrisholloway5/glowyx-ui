import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tabs-row",
  title: "Tabs Row",
  description: "The looks of a list of Tabs, and what it does with tabs that have no room.",
  exports: ["TabsListLabels"],
  size: {
    limit: 4700,
    why: "The four looks across and down, the arrows, the menu and the indicator, which share one row. It loads Menu late, which weighs ten times as much.",
  },
} as const satisfies Item;
