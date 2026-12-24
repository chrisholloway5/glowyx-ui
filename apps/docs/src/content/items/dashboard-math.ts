import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "dashboard-math",
  title: "Dashboard Math",
  description:
    "Changes, rates, weighted means and forecasts, worked out so that figures stay honest.",
} as const satisfies Item;
