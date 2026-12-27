import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rich-text-undo",
  title: "Rich Text Undo",
  description: "The steps that the rich text editor takes back and forward again.",
} as const satisfies Item;
