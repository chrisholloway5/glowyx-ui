import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "nav-item-classes",
  title: "Nav Item Classes",
  description: "How a row of a navigation looks: resting, hovered, current, disabled, icon only.",
  exports: ["navItemClasses", "isCurrentPath"],
} as const satisfies Item;
