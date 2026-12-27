import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rich-text-place",
  title: "Rich Text Place",
  description:
    "Keeps the caret and pictures on their way where they are when the text of the rich text editor changes from outside.",
} as const satisfies Item;
