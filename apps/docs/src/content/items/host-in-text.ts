import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "host-in-text",
  title: "Host in Text",
  description: "Keeps the name of a site in one piece in a sentence that runs from right to left.",
} as const satisfies Item;
