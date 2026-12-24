import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rich-text-format",
  title: "Rich Text Format",
  description:
    "Reads and writes the HTML of the rich text editor, and keeps it to what is allowed.",
  size: {
    limit: 6_000,
    why: "It reads what word processors and web pages put on a clipboard, writes HTML back, and has the editor's divider and picture.",
  },
} as const satisfies Item;
