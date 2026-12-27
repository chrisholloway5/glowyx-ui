import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "exact-text",
  title: "Exact Text",
  description: "Writes a text so that its blanks and the signs that can't be seen are not missed.",
} as const satisfies Item;
