import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tabs-variants",
  title: "Tabs Variants",
  description: "The indicator that glides between Tabs, and the counts in them.",
  exports: [
    "TabsCount",
    "TabsCountOwnProps",
    "TabsCountProps",
    "TabsIndicator",
    "TabsIndicatorProps",
  ],
} as const satisfies Item;
