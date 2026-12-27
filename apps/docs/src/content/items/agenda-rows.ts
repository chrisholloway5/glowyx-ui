import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "agenda-rows",
  title: "Agenda Rows",
  description: "Which events stand under which day of a list, and what of them is over.",
} as const satisfies Item;
