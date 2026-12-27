import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "refusal-text",
  title: "Refusal Text",
  description: "What a piece says when the app refuses: the app's words, else its own.",
} as const satisfies Item;
