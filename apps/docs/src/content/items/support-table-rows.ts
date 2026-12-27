import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "support-table-rows",
  title: "Support Table Rows",
  description: "Works out what differs in a Support Table, and how much of the audience has it.",
} as const satisfies Item;
