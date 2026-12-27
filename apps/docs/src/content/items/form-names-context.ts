import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "form-names-context",
  title: "Form Names Context",
  description: "Tells the parts of a Form when they may give its fields other names.",
} as const satisfies Item;
