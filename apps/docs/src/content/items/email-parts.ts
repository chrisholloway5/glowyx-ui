import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "email-parts",
  title: "Email Parts",
  description: "The colours, the type and the tables that the parts of a mail share.",
} as const satisfies Item;
