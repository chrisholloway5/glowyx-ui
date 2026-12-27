import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "history-entry",
  title: "History Entry",
  description:
    "Adds an entry to the browser's history, without a jump of the page on the way back.",
} as const satisfies Item;
