import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tool-approval-text",
  title: "Tool Approval Text",
  description: "Finds the characters that nobody can see in what a Tool Approval shows.",
} as const satisfies Item;
