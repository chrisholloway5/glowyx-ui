import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "certificate-field-parts",
  title: "Certificate Field Parts",
  description: "The field for one text, its notes and what a form sends.",
} as const satisfies Item;
