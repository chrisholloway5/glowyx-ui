import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "people-picker-list",
  title: "People Picker List",
  description: "The field and list that pickers of people and records share, with their states.",
} as const satisfies Item;
