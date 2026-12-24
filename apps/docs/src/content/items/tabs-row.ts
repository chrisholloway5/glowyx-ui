import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tabs-row",
  title: "Tabs Row",
  description: "The looks of a list of Tabs, and what it does with tabs that have no room.",
  exports: ["TabsListLabels"],
  size: {
    limit: 4600,
    why: "The four looks across and down, the arrows, the menu and the indicator, which share one row.",
  },
} as const satisfies Item;
