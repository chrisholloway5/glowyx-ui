import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "row-focus",
  title: "Row Focus",
  description: "Keeps the focus in a table when the row that holds it goes.",
} as const satisfies Item;
