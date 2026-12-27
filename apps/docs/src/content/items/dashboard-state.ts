import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "dashboard-state",
  title: "Dashboard State",
  description:
    "Writes a dashboard's period and filters into an address, and reads them on a server.",
  exports: [
    "DashboardField",
    "DashboardOptions",
    "DashboardPeriod",
    "DashboardSchema",
    "DashboardSearch",
    "DashboardState",
    "dashboardStateToQuery",
    "parseDashboardState",
  ],
} as const satisfies Item;
