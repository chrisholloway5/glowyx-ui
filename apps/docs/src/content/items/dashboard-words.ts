import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "dashboard-words",
  title: "Dashboard Words",
  description: "Says a dashboard's period and filters in one sentence, on a server too.",
  exports: ["DashboardStateLabels", "DescribeDashboardOptions", "describeDashboardState"],
} as const satisfies Item;
