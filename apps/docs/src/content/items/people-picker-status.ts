import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "people-picker-status",
  title: "People Picker Status",
  description: "The line below a picker's rows that says what goes on, and offers another try.",
} as const satisfies Item;
