import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "text-rects",
  title: "Text Rects",
  description: "Measures where each line, word or letter of real text stands.",
  exports: ["textRects", "TextRect"],
} as const satisfies Item;
