import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "pie-chart-layout",
  title: "Pie Chart Layout",
  description: "Which slices a pie has, and where their names stand beside it.",
} as const satisfies Item;
