import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "recipients-field-text",
  title: "Recipients Field Text",
  description: "The words of the Recipients Field, and how typed and pasted addresses are read.",
} as const satisfies Item;
