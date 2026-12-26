import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "mentions-input-text",
  title: "Mentions Input Text",
  description: "Keeps the mentions of a text in their places while somebody changes it.",
} as const satisfies Item;
