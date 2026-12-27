import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-sizes",
  title: "Chart Sizes",
  description: "Lets the charts measure their room and their labels before the browser paints.",
} as const satisfies Item;
