import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rich-text-commands",
  title: "Rich Text Commands",
  description:
    "What the commands and keys of the rich text editor do to its text: blocks, links, code, lists and plain text from a clipboard.",
} as const satisfies Item;
