import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "recipients-field-line",
  title: "Recipients Field Line",
  description: "One line of the Recipients Field: its box, its suggestions and the menu of a chip.",
} as const satisfies Item;
