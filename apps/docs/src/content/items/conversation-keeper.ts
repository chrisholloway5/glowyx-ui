import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "conversation-keeper",
  title: "Conversation Keeper",
  description:
    "Keeps what one reads in a chat where it is, and makes room for a question at the top.",
} as const satisfies Item;
