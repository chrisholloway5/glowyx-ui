import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "density-chart-groups",
  title: "Density Chart Groups",
  description: "Gathers measured values into groups, and smooths all of them by one width.",
} as const satisfies Item;
