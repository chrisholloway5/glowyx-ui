import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "people-picker-list",
  title: "People Picker List",
  description: "The field and list that pickers of people and records share, with their states.",
  size: {
    limit: 2_600,
    why: "Two fields in one, for one choice and for several, with groups, teams that open, further pages, a row that makes a new record, and the keys for all of it.",
  },
} as const satisfies Item;
