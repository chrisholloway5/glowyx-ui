import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rich-text-read",
  title: "Rich Text Read",
  description:
    "Reads HTML from a value or a clipboard for the rich text editor, and takes only what it knows.",
  size: {
    limit: 4_500,
    why: "It reads what word processors and web pages put on a clipboard, with their lists, tables and styles, and keeps every letter of it.",
  },
} as const satisfies Item;
