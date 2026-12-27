import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "domain-records-words",
  title: "Domain Records Words",
  description: "Writes an entry's name with and without its domain, and names the usual faults.",
} as const satisfies Item;
