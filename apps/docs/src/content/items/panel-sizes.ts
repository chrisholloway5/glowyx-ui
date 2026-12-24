import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "panel-sizes",
  title: "Panel Sizes",
  description: "The sums behind Resizable Panels: units, limits, and what a moved border does.",
} as const satisfies Item;
