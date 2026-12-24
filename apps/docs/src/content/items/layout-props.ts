import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "layout-props",
  title: "Layout Props",
  description: "The values and classes the layout parts share, for each screen width.",
  exports: ["LayoutItemOwnProps", "Responsive", "Size", "Space", "layoutItemStyle", "layoutStyle"],
} as const satisfies Item;
