import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "demo-chat",
  title: "Demo Chat",
  description: "Keeps the chats of useDemoChat, and writes their answers from a script.",
  size: {
    limit: 3000,
    why: "Versions, a history, stopping, going on and a question that waits, for all AI templates.",
  },
} as const satisfies Item;
