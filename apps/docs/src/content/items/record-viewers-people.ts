import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "record-viewers-people",
  title: "Record Viewers People",
  description: "Each viewer of a record once, in the order they came, and who begins to write.",
} as const satisfies Item;
