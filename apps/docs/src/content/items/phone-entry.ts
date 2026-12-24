import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "phone-entry",
  title: "Phone Entry",
  description: "What a Phone Input makes of its text and the country beside it.",
} as const satisfies Item;
