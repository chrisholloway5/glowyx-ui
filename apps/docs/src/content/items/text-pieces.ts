import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "text-pieces",
  title: "Text pieces",
  description: "Cuts text into words and letters, the same way on the server and in every browser.",
} as const satisfies Item;
