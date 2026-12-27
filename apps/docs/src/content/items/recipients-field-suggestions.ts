import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "recipients-field-suggestions",
  title: "Recipients Field Suggestions",
  description: "The list of people and groups that a line of the Recipients Field suggests.",
} as const satisfies Item;
