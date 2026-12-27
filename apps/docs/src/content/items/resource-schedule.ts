import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "resource-schedule",
  title: "Resource Schedule",
  description: "Time as a line with bookings along it, and whether somebody is free at a time.",
  exports: ["isResourceFree", "IsResourceFreeOptions"],
} as const satisfies Item;
