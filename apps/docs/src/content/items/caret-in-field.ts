import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "caret-in-field",
  title: "Caret In Field",
  description: "Measures where a letter of an input or a textarea stands on the screen.",
} as const satisfies Item;
