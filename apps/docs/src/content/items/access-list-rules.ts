import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "access-list-rules",
  title: "Access List Rules",
  description: "The types and words of Access List, and who is the last owner.",
  exports: ["AccessEntry", "AccessRight", "AccessLink", "AccessListLabels"],
} as const satisfies Item;
