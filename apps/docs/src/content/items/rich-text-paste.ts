import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rich-text-paste",
  title: "Rich Text Paste",
  description: "Puts what a clipboard or a drop brings into the text of the rich text editor.",
} as const satisfies Item;
