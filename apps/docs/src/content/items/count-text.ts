import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "count-text",
  title: "Count Text",
  description:
    "Counts characters or words as people see them, the same in the browser and on a server.",
  exports: ["countText", "TextUnit"],
} as const satisfies Item;
