import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "field-in-use-hold",
  title: "Field in Use Hold",
  description:
    "Tells the controls of a field that they are somebody else's, and keeps presses out.",
} as const satisfies Item;
