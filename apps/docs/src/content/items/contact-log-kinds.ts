import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "contact-log-kinds",
  title: "Contact Log Kinds",
  description: "The kind of a contact in a Contact Log, as radios.",
} as const satisfies Item;
