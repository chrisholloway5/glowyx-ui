import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "conversation-list-groups",
  title: "Conversation List groups",
  description: "Puts items under Today, Yesterday, the last week, the last month and months.",
  exports: ["groupByDate", "DateGroup", "DateGroupLabels", "GroupByDateOptions"],
} as const satisfies Item;
